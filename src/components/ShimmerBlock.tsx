import React from 'react';
import {Animated, Easing, StyleProp, View, ViewStyle} from 'react-native';
import {styles} from '../styles/appStyles';

type ShimmerBlockProps = {
  style?: StyleProp<ViewStyle>;
  rounded?: boolean;
};

export function ShimmerBlock({style, rounded = true}: ShimmerBlockProps) {
  const translateX = React.useRef(new Animated.Value(-1)).current;

  React.useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(translateX, {
        toValue: 1,
        duration: 1100,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: true,
      }),
    );
    loop.start();

    return () => loop.stop();
  }, [translateX]);

  return (
    <View style={[styles.shimmerBase, rounded && styles.shimmerRounded, style]}>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.shimmerHighlight,
          {
            transform: [
              {
                translateX: translateX.interpolate({
                  inputRange: [-1, 1],
                  outputRange: [-180, 180],
                }),
              },
            ],
          },
        ]}
      />
    </View>
  );
}
