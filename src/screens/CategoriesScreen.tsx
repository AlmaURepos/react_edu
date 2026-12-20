import React, {useRef, useState} from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import {Icon, Text} from 'react-native-paper';
import {Button, Chip, TextInput} from '../components/controls';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import type {RootStackParamList} from '../navigation/types';
import type {Category, Flow} from '../types';
import {useFinance} from '../store/useFinance';
import {archiveCategory, saveCategory} from '../services/repository';
import {newId} from '../services/backend';
import {obligationCategory} from '../utils/constants';
import {useAction} from '../utils/useAction';
import {AppHeader, ErrorNotice, Page, Sheet, Tabs} from '../components/common';
import {IconTile, SectionHeader} from '../components/kit';
import {colors, fontFamily, ui} from '../theme/theme';
import {financeTone} from '../theme/presentation';
import {matchesCategory} from '../utils/statistics';

function subcategoryCount(value: number): string {
  if (!value) { return 'Без подкатегорий'; }
  const last = value % 10;
  const teen = value % 100 >= 11 && value % 100 <= 14;
  return value + ' ' + (teen ? 'подкатегорий' : last === 1 ? 'подкатегория' : last >= 2 && last <= 4 ? 'подкатегории' : 'подкатегорий');
}

export function CategoriesScreen({route, navigation}: NativeStackScreenProps<RootStackParamList, 'Categories'>) {
  const {categories, operations, user} = useFinance();
  const [flow, setFlow] = useState<Flow>(route.params?.flow ?? 'expense');
  const [editing, setEditing] = useState<Category | null>(null);
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [parentId, setParentId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const id = useRef('');
  const action = useAction();
  const begin = (category: Category | null, parent: string | null = null) => {
    id.current = category?.id ?? newId(user!.uid);
    setEditing(category); setName(category?.name ?? ''); setParentId(category?.parentId ?? parent); setDeleting(false); action.clearError(); setOpen(true);
  };
  const historyCount = editing ? operations.filter(op => op.entries.some(entry => matchesCategory(entry, editing.id))).length : 0;
  const items = categories.filter(category => category.active && category.flow === flow).sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
  const roots = items.filter(category => !category.system && !category.parentId);
  const dots = (label: string, onPress: () => void) => <Pressable hitSlop={10} accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={styles.dots}><Icon source="dots-vertical" size={20} color={colors.muted}/></Pressable>;

  return <View style={ui.fill}>
    <AppHeader title="Категории" back addLabel="Добавить категорию" onAdd={() => begin(null)}/>
    <Page>
      <Tabs segmented value={flow} onChange={value => { setFlow(value); setExpanded(null); }} items={[{value: 'expense', label: 'Расходы'}, {value: 'income', label: 'Доходы'}]}/>
      <View style={ui.group}>{roots.map((category, index) => {
        const children = items.filter(child => child.parentId === category.id);
        const isOpen = expanded === category.id;
        return <View key={category.id}>
          {index > 0 && <View style={ui.itemDivider}/>}
          <Pressable style={ui.item} accessibilityRole="button" accessibilityState={{expanded: isOpen}} accessibilityLabel={`${category.name}, ${subcategoryCount(children.length)}`} onPress={() => setExpanded(isOpen ? null : category.id)}>
            <IconTile name={category.name}/>
            <View style={ui.grow}>
              <Text style={ui.itemTitle} numberOfLines={2}>{category.name}</Text>
              <Text style={ui.itemSub}>{subcategoryCount(children.length)}</Text>
            </View>
            {dots('Действия с категорией ' + category.name, () => begin(category))}
            <View style={isOpen && styles.flipped}><Icon source="chevron-down" size={22} color={isOpen ? colors.primary : colors.faint}/></View>
          </Pressable>
          {isOpen && <View style={styles.children}>
            {children.map(child => <View key={child.id} style={styles.child}>
              <View style={[styles.dot, {backgroundColor: financeTone(category.name)}]}/>
              <Text style={[styles.childName, ui.grow]} numberOfLines={2}>{child.name}</Text>
              {dots('Изменить подкатегорию ' + child.name, () => begin(child))}
            </View>)}
            <Pressable style={styles.child} accessibilityRole="button" onPress={() => begin(null, category.id)}>
              <Icon source="plus" size={17} color={colors.primary}/><Text style={ui.link}>Добавить подкатегорию</Text>
            </Pressable>
          </View>}
        </View>;
      })}</View>
      <SectionHeader label="Служебные"/>
      <View style={ui.group}>{items.filter(category => category.system).map((category, index) => {
        const obligation = category.id === obligationCategory(flow);
        return <View key={category.id}>
          {index > 0 && <View style={ui.itemDivider}/>}
          <Pressable style={ui.item} disabled={!obligation} accessibilityRole={obligation ? 'button' : undefined} accessibilityLabel={obligation ? 'Открыть обязательства' : category.name + ' · служебная категория'} onPress={() => navigation.navigate('Obligations')}>
            <IconTile name={category.name}/>
            <Text style={[ui.itemTitle, ui.grow]}>{category.name}</Text>
            <Icon source={obligation ? 'chevron-right' : 'lock-outline'} color={colors.faint} size={20}/>
          </Pressable>
        </View>;
      })}</View>
      <Text style={ui.note}>Через меню ⋮ можно переименовать категорию, перенести её под другую или сделать самостоятельной. Сохранённые операции и их группировка не меняются. Обязательства и комиссия — служебные категории.</Text>
    </Page>
    <Sheet title={deleting ? 'Удалить категорию?' : editing ? 'Изменить категорию' : 'Новая категория'} visible={open} onClose={() => { if (!action.busy) { setOpen(false); } }}>
      {deleting ? <Text style={[ui.label, {color: colors.secondary}]}>{historyCount ? `По этой категории есть операции в истории (${historyCount}). ` : ''}Категория будет удалена из выбора для новых операций. История сохранится.{editing?.childIds?.length ? ' Сначала перенесите или удалите её подкатегории.' : ''}</Text> : <>
        <TextInput mode="flat" label="Название категории" value={name} onChangeText={setName} maxLength={80} disabled={action.busy} style={ui.field}/>
        <Text style={ui.sectionLabel}>Родительская категория</Text>
        <View style={ui.wrap}>
          <Chip selected={!parentId} icon={!parentId ? 'check' : undefined} showSelectedCheck={false} disabled={action.busy} onPress={() => setParentId(null)}>Самостоятельная</Chip>
          {roots.filter(category => category.id !== editing?.id).map(category => <Chip key={category.id} selected={parentId === category.id} showSelectedCheck={false} disabled={action.busy || !!editing?.childIds?.length} onPress={() => setParentId(category.id)}>{category.name}</Chip>)}
        </View>
        <Text style={ui.note}>{editing?.childIds?.length ? 'Чтобы перенести эту категорию, сначала перенесите или удалите её подкатегории.' : 'Изменения применяются только к новым операциям. Старые названия и структура в истории сохраняются.'}</Text>
      </>}
      <ErrorNotice text={action.error}/>
      <Button mode="contained" buttonColor={deleting ? colors.red : undefined} loading={action.busy} disabled={action.busy} onPress={() => action.run(async () => {
        if (deleting) { await archiveCategory(user!.uid, id.current); }
        else { await saveCategory(user!.uid, id.current, flow, name, parentId); }
        setOpen(false);
      })}>{deleting ? 'Удалить из выбора' : 'Сохранить'}</Button>
      {editing && !deleting && <Button textColor={colors.red} disabled={action.busy} onPress={() => { action.clearError(); setDeleting(true); }}>Удалить категорию</Button>}
      <Button disabled={action.busy} onPress={() => setOpen(false)}>Отмена</Button>
    </Sheet>
  </View>;
}

const styles = StyleSheet.create({
  dots: {padding: 2},
  flipped: {transform: [{rotate: '180deg'}]},
  children: {backgroundColor: '#EEF1F5', marginHorizontal: 9, marginBottom: 9, borderRadius: 13, overflow: 'hidden'},
  child: {flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 13, minHeight: 41},
  dot: {width: 6, height: 6, borderRadius: 3},
  childName: {fontFamily, fontSize: 12, color: colors.text},
});
