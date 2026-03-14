import React from 'react';
import {Animated, Easing, Image, Text, View} from 'react-native';
import logoImage from '../assets/Logo.jpeg';
import {styles} from '../styles/appStyles';

export function SplashScreen() {
  const fade = React.useRef(new Animated.Value(0)).current;
  const rise = React.useRef(new Animated.Value(16)).current;
  const scale = React.useRef(new Animated.Value(0.94)).current;

  React.useEffect(() => {
    Animated.parallel([
      Animated.timing(fade, {
        toValue: 1,
        duration: 520,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(rise, {
        toValue: 0,
        duration: 520,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(scale, {
        toValue: 1,
        duration: 520,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [fade, rise, scale]);

  return (
    <View style={styles.centeredSplash}>
      <Animated.View style={[styles.splashCard, {opacity: fade, transform: [{translateY: rise}, {scale}]}]}>
        <Image source={logoImage} style={styles.logoImageLarge} resizeMode="contain" />
        <Text style={styles.splashTitle}>Shri Krishna Furniture</Text>
        <Text style={styles.splashTagline}>Fast - Scalable - Integrated</Text>
        <Text style={styles.splashHelperText}>Furniture and electronics for every room</Text>
        <View style={styles.splashProgressRow}>
          <View style={[styles.splashProgressDot, styles.splashProgressDotActive]} />
          <View style={styles.splashProgressDot} />
          <View style={styles.splashProgressDot} />
        </View>
      </Animated.View>
    </View>
  );
}
