import React from 'react';
import Svg, {Rect} from 'react-native-svg';
import {colors} from '../theme/theme';

/** Логотип «Стопка» (из Shygyndar): три счёта, сложенные вместе. */
export function Logo({size = 96, inverted = false, color = colors.primary}: {size?: number; inverted?: boolean; color?: string}) {
  const mark = inverted ? color : '#FFFFFF';
  return <Svg width={size} height={size} viewBox="0 0 100 100" accessibilityLabel="Логотип SmartBudget">
    <Rect width="100" height="100" rx="28" fill={inverted ? '#FFFFFF' : color}/>
    <Rect x="32" y="24" width="48" height="14" rx="7" fill={mark} opacity={0.45}/>
    <Rect x="27" y="43" width="48" height="14" rx="7" fill={mark} opacity={0.72}/>
    <Rect x="22" y="62" width="48" height="14" rx="7" fill={mark}/>
  </Svg>;
}
