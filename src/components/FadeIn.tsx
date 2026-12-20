import React, {useEffect, useRef} from 'react';
import {Animated, type StyleProp, type ViewStyle} from 'react-native';

/**
 * Микроанимация (Animated API): блок плавно появляется и «въезжает» снизу.
 * При смене trigger (например, выбранного дня) анимация повторяется.
 */
export function FadeIn({children, trigger, style}: React.PropsWithChildren<{trigger?: string | number; style?: StyleProp<ViewStyle>}>) {
  const progress = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    progress.setValue(0);
    Animated.timing(progress, {toValue: 1, duration: 380, useNativeDriver: true}).start();
  }, [progress, trigger]);
  const translateY = progress.interpolate({inputRange: [0, 1], outputRange: [14, 0]});
  return <Animated.View style={[style, {opacity: progress, transform: [{translateY}]}]}>{children}</Animated.View>;
}
