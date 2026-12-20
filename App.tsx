import React from 'react';
import {StatusBar, View} from 'react-native';
import {Provider} from 'react-redux';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {PaperProvider} from 'react-native-paper';
import {MaterialCommunityIcons} from '@expo/vector-icons';
import {useFonts, Inter_400Regular} from '@expo-google-fonts/inter';
import {store} from './src/store';
import {FinanceSync} from './src/store/FinanceSync';
import {PreferencesProvider} from './src/store/preferences';
import {AppNavigation} from './src/navigation/AppNavigation';
import {theme} from './src/theme/theme';

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

export default function App() {
  // Шрифт Inter, как в Shygyndar (тема использует fontFamily: 'Inter').
  const [fontsLoaded] = useFonts({Inter: Inter_400Regular});
  if (!fontsLoaded) { return <View style={{flex: 1, backgroundColor: '#FFFFFF'}}/>; }
  return <Provider store={store}>
    <SafeAreaProvider>
      <PaperProvider theme={theme} settings={{icon: props => <MaterialCommunityIcons {...props} name={props.name as IconName}/>}}>
        <StatusBar barStyle="dark-content"/>
        <FinanceSync/>
        <PreferencesProvider><AppNavigation/></PreferencesProvider>
      </PaperProvider>
    </SafeAreaProvider>
  </Provider>;
}
