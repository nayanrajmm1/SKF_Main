import React from 'react';
import {Animated, Image, Text, TouchableOpacity, View} from 'react-native';
import logoImage from '../assets/Logo.jpeg';
import {styles} from '../styles/appStyles';

type AppHeaderProps = {
  appName: string;
  cartCount: number;
  wishlistCount: number;
  showCart?: boolean;
  onMenuPress: () => void;
  onBrandPress: () => void;
  onWishlistPress: () => void;
  onCartPress: () => void;
};

export function AppHeader({
  appName,
  cartCount,
  wishlistCount,
  showCart = true,
  onMenuPress,
  onBrandPress,
  onWishlistPress,
  onCartPress,
}: AppHeaderProps) {
  const badgeScale = React.useRef(new Animated.Value(1)).current;
  const prevCartCount = React.useRef(cartCount);

  React.useEffect(() => {
    if (cartCount > prevCartCount.current) {
      badgeScale.setValue(0.82);
      Animated.spring(badgeScale, {
        toValue: 1,
        useNativeDriver: true,
        friction: 4,
        tension: 140,
      }).start();
    }
    prevCartCount.current = cartCount;
  }, [badgeScale, cartCount]);

  return (
    <View style={styles.header}>
      <TouchableOpacity style={styles.headerIconButton} onPress={onMenuPress}>
        <Text style={styles.headerIcon}>☰</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.headerBrandWrap} activeOpacity={0.92} onPress={onBrandPress}>
        <Image source={logoImage} style={styles.logoImage} resizeMode="contain" />
        <Text style={styles.brand} numberOfLines={1}>
          {appName}
        </Text>
      </TouchableOpacity>

      <View style={styles.headerActionRow}>
        <TouchableOpacity style={styles.headerIconButton} onPress={onWishlistPress}>
          <Text style={styles.headerIcon}>♡</Text>
          {wishlistCount > 0 ? (
            <View style={styles.headerBadge}>
              <Text style={styles.headerBadgeText}>{wishlistCount > 9 ? '9+' : wishlistCount}</Text>
            </View>
          ) : null}
        </TouchableOpacity>

        {showCart ? (
          <TouchableOpacity style={styles.headerIconButton} onPress={onCartPress}>
            <Text style={styles.headerIcon}>🛒</Text>
            {cartCount > 0 ? (
              <Animated.View style={[styles.headerBadge, {transform: [{scale: badgeScale}]}]}>
                <Text style={styles.headerBadgeText}>{cartCount > 9 ? '9+' : cartCount}</Text>
              </Animated.View>
            ) : null}
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
}
