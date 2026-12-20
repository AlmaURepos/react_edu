import React, {useEffect, useState} from 'react';
import {View} from 'react-native';
import {registerRootComponent} from 'expo';
import {loadAccent} from './src/theme/accent';

// Сначала читаем выбранный цвет оформления, и только потом загружаем приложение:
// тема и стили собираются при загрузке модулей и берут цвет, который уже выбран (как в Shygyndar).
function Root() {
  const [App, setApp] = useState<React.ComponentType | null>(null);
  useEffect(() => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    loadAccent().finally(() => setApp(() => (require('./App') as {default: React.ComponentType}).default));
  }, []);
  return App ? React.createElement(App) : React.createElement(View, {style: {flex: 1, backgroundColor: '#FFFFFF'}});
}

registerRootComponent(Root);
