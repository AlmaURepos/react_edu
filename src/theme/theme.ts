import {StyleSheet} from 'react-native';
import {configureFonts, MD3LightTheme} from 'react-native-paper';
import {activeAccent} from './accent';

export const fontFamily = 'Inter';

// Цвет оформления выбирается в настройках и применяется при следующем запуске.
const accent = activeAccent();

export const colors = {
  background: '#FFFFFF', surface: '#F4F5F7', card: '#FFFFFF', text: '#111318', secondary: '#5E636E',
  muted: '#7B808B', faint: '#A3A8B2', primary: accent.primary, primaryDark: accent.primaryDark, pale: accent.pale,
  green: '#15A34A', greenSoft: '#E7F6EC', greenOnDark: '#7BE2A4', red: '#E5484D', redSoft: '#FDECEC', redOnDark: '#FF9C9C',
  border: '#E8EAEE', chart: '#F2711C', primaryText: accent.primary, accentSurface: accent.pale, field: '#F4F5F7',
  track: '#E3E5E9', chip: '#F2F3F5', overlay: 'rgba(10, 12, 18, 0.42)', white: '#FFFFFF',
};

export const gradients = {
  primary: accent.gradient,
  sea: accent.capital,
};

export const theme = {
  ...MD3LightTheme,
  roundness: 4,
  // Только семейство шрифта: размер и межстрочный интервал задаются в стилях, иначе крупный текст обрезается.
  fonts: configureFonts({config: {fontFamily, letterSpacing: 0}}),
  animation: {...MD3LightTheme.animation, scale: 0},
  colors: {
    ...MD3LightTheme.colors,
    primary: colors.primary,
    onPrimary: '#FFFFFF',
    primaryContainer: colors.pale,
    onPrimaryContainer: colors.primaryText,
    secondary: colors.secondary,
    secondaryContainer: colors.pale,
    onSecondaryContainer: colors.primaryText,
    background: colors.background,
    surface: colors.background,
    surfaceVariant: colors.field,
    onSurface: colors.text,
    onSurfaceVariant: colors.muted,
    outline: colors.border,
    outlineVariant: colors.border,
    surfaceDisabled: '#ECEEF1',
    onSurfaceDisabled: '#A3A8B2',
    backdrop: colors.overlay,
    error: colors.red,
    elevation: {...MD3LightTheme.colors.elevation, level0: 'transparent', level1: colors.background, level2: colors.background, level3: colors.background, level4: colors.background, level5: colors.background},
  },
};

const tabular = {fontVariant: ['tabular-nums' as const]};

export const ui = StyleSheet.create({
  fill: {flex: 1, backgroundColor: colors.background},
  page: {paddingHorizontal: 15, paddingTop: 4, paddingBottom: 110, gap: 10},
  center: {flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, gap: 18, backgroundColor: colors.background},
  row: {flexDirection: 'row', alignItems: 'center', gap: 10},
  between: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10},
  wrap: {flexDirection: 'row', flexWrap: 'wrap', gap: 6},
  grow: {flex: 1, minWidth: 0},
  gap: {gap: 10},
  card: {backgroundColor: colors.surface, borderRadius: 18, padding: 13, gap: 8, overflow: 'hidden'},
  heading: {fontFamily, fontSize: 15, lineHeight: 20, fontWeight: '600', color: colors.text},
  section: {fontFamily, fontSize: 15, lineHeight: 20, fontWeight: '600', color: colors.text, marginTop: 6},
  label: {fontFamily, fontSize: 13, lineHeight: 18, color: colors.text},
  money: {fontFamily, fontSize: 13, lineHeight: 18, fontWeight: '600', color: colors.text, ...tabular},
  muted: {fontFamily, fontSize: 12, color: colors.muted, lineHeight: 17},
  amount: {fontFamily, fontSize: 13, fontWeight: '600', color: colors.green, ...tabular, flexShrink: 1, textAlign: 'right'},
  total: {fontFamily, fontSize: 13, fontWeight: '600', color: colors.primary, ...tabular, flexShrink: 1, textAlign: 'right'},
  error: {backgroundColor: colors.redSoft, borderRadius: 14, padding: 12, gap: 8},
  errorText: {fontFamily, color: '#B4262B', fontSize: 13, lineHeight: 19},
  info: {backgroundColor: colors.pale, borderRadius: 14, padding: 12},
  chip: {backgroundColor: colors.chip, borderRadius: 999, borderWidth: 0, elevation: 0, shadowOpacity: 0},
  chipSelected: {backgroundColor: colors.primary},
  field: {backgroundColor: colors.field, borderRadius: 15, borderTopLeftRadius: 15, borderTopRightRadius: 15, overflow: 'hidden', fontSize: 15},
  horizontal: {gap: 6, paddingVertical: 2},
  tab: {flex: 1, alignItems: 'center', paddingTop: 7, paddingBottom: 5, gap: 5},
  tabLabel: {fontFamily, fontSize: 12, fontWeight: '500', color: colors.secondary},
  tabActive: {fontWeight: '600', color: colors.primary},
  underline: {width: 40, height: 3, borderRadius: 2, backgroundColor: colors.primary},
  underlineEmpty: {width: 40, height: 3},
  divider: {marginVertical: 0, backgroundColor: colors.border},
  badge: {minWidth: 46, paddingHorizontal: 6, paddingVertical: 4, borderRadius: 8, alignItems: 'center'},
  button: {borderRadius: 14, borderWidth: 0, elevation: 0, shadowOpacity: 0},
  buttonContent: {minHeight: 44},
  buttonLabel: {fontFamily, fontSize: 14, lineHeight: 19, fontWeight: '600', letterSpacing: 0, marginVertical: 10, marginHorizontal: 14},
  iconButton: {margin: 0, borderRadius: 999, borderWidth: 0, elevation: 0, shadowOpacity: 0},
  header: {backgroundColor: colors.background, paddingHorizontal: 7, height: 52, elevation: 0},
  headerTitle: {fontFamily, fontSize: 17, fontWeight: '600', color: colors.text, letterSpacing: -0.2},
  headerAdd: {margin: 0, marginRight: 8, borderRadius: 999, backgroundColor: colors.primary, elevation: 0},
  menu: {borderRadius: 16, backgroundColor: colors.background, paddingVertical: 5, boxShadow: '0px 10px 32px rgba(17, 19, 24, 0.20)'},
  listItem: {paddingVertical: 4, paddingHorizontal: 0},
  listTitle: {fontFamily, fontSize: 13, lineHeight: 18, fontWeight: '500', color: colors.text},
  listDescription: {fontFamily, fontSize: 11, lineHeight: 15, color: colors.muted},
  accountRow: {gap: 7, paddingVertical: 4},
  accountName: {flex: 1, minWidth: 0},
  categoryRow: {gap: 4, paddingVertical: 0},
  summary: {borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 14},
  loginBadge: {width: 96, height: 96, borderRadius: 26, alignItems: 'center', justifyContent: 'center', marginBottom: 6, boxShadow: `0px 12px 24px ${accent.primary}47`},
  // Новые элементы редизайна
  group: {backgroundColor: colors.surface, borderRadius: 18, overflow: 'hidden'},
  item: {flexDirection: 'row', alignItems: 'center', gap: 11, paddingHorizontal: 13, paddingVertical: 9, minHeight: 51},
  itemDivider: {height: 1, backgroundColor: colors.border, marginLeft: 13},
  itemTitle: {fontFamily, fontSize: 13, lineHeight: 17, fontWeight: '500', color: colors.text},
  itemSub: {fontFamily, fontSize: 11, lineHeight: 15, color: colors.muted, marginTop: 1},
  itemAmount: {fontFamily, fontSize: 13, fontWeight: '600', color: colors.text, textAlign: 'right', ...tabular},
  sectionRow: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', paddingHorizontal: 4, paddingTop: 8},
  sectionLabel: {fontFamily, fontSize: 12, fontWeight: '500', color: colors.muted},
  sectionTitle: {fontFamily, fontSize: 15, fontWeight: '600', color: colors.text},
  link: {fontFamily, fontSize: 12, fontWeight: '600', color: colors.primary},
  bigAmount: {fontFamily, fontSize: 31, lineHeight: 36, fontWeight: '700', letterSpacing: -0.6, color: colors.text, ...tabular},
  note: {fontFamily, fontSize: 11, lineHeight: 16, color: colors.muted, paddingHorizontal: 4},
});
