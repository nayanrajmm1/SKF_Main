import React, {memo} from 'react';
import {Image, Text, TouchableOpacity, View} from 'react-native';
import {ShimmerBlock} from './ShimmerBlock';
import {buildImageSource, formatPrice} from '../services/productService';
import {styles} from '../styles/appStyles';
import {Product} from '../types/app';

type ProductCardProps = {
  item: Product;
  onPress: () => void;
  onAddToCart?: () => void;
  showAddButton?: boolean;
  compact?: boolean;
  fillWidth?: boolean;
  wishlistActive?: boolean;
  onToggleWishlist?: () => void;
  onBuyWhatsApp?: () => void;
};

export const ProductCard = memo(function ProductCard({
  item,
  onPress,
  onAddToCart,
  showAddButton = true,
  compact = false,
  fillWidth = false,
  wishlistActive = false,
  onToggleWishlist,
  onBuyWhatsApp,
}: ProductCardProps) {
  const primaryImage = item.images[0] || '';
  const hideCatalogPrice = item.category === 'Mattresses';
  const [imageError, setImageError] = React.useState(false);
  const [imageLoaded, setImageLoaded] = React.useState(false);

  React.useEffect(() => {
    setImageError(false);
    setImageLoaded(false);
  }, [item.id, primaryImage]);

  return (
    <View
      style={[
        styles.productCard,
        compact && styles.productCardCompact,
        fillWidth && styles.productCardFillWidth,
      ]}
    >
      <TouchableOpacity activeOpacity={0.92} onPress={onPress} style={styles.flexOne}>
      <View style={styles.productBadgeRow}>
        {item.newLaunch ? (
          <View style={[styles.productBadgePill, styles.productBadgeAmber]}>
            <Text style={styles.productBadgeText}>New</Text>
          </View>
        ) : null}
        {item.bestSeller ? (
          <View style={[styles.productBadgePill, styles.productBadgeBlue]}>
            <Text style={styles.productBadgeText}>Best</Text>
          </View>
        ) : null}
        {item.availability === 'out_of_stock' ? (
          <View style={[styles.productBadgePill, styles.productBadgeMuted]}>
            <Text style={styles.productBadgeText}>Pre-book</Text>
          </View>
        ) : item.offerPercent > 0 ? (
          <View style={styles.productBadgePill}>
            <Text style={styles.productBadgeText}>{`${item.offerPercent}% OFF`}</Text>
          </View>
        ) : null}
      </View>
      {onToggleWishlist ? (
        <TouchableOpacity
          style={styles.productWishlistButton}
          onPress={onToggleWishlist}
          hitSlop={{top: 8, bottom: 8, left: 8, right: 8}}>
          <Text style={[styles.productWishlistIcon, wishlistActive && styles.productWishlistIconActive]}>
            {wishlistActive ? '♥' : '♡'}
          </Text>
        </TouchableOpacity>
      ) : null}
      <View style={styles.productImageShell}>
        {!imageLoaded ? <ShimmerBlock style={[styles.productImagePlaceholder, compact && styles.productImageCompact]} /> : null}
        {!imageError && primaryImage ? (
          <Image
            source={buildImageSource(primaryImage, 'thumb')}
            style={[styles.productImage, compact && styles.productImageCompact, !imageLoaded && styles.hiddenImage]}
            resizeMode="cover"
            fadeDuration={0}
            onError={() => {
              setImageError(true);
              setImageLoaded(true);
            }}
            onLoadEnd={() => {
              setImageLoaded(true);
            }}
          />
        ) : (
          <View style={[styles.productImage, compact && styles.productImageCompact, styles.productImageFallback]} />
        )}
      </View>
      <View style={[styles.productBody, compact && styles.productBodyCompact]}>
        <Text style={styles.productName} numberOfLines={2}>
          {item.name}
        </Text>
        <View style={styles.productPriceBlock}>
          {!hideCatalogPrice ? (
            <>
            <Text style={styles.productMrpSmall}>{formatPrice(item.mrp)}</Text>
            <Text style={styles.productPriceSmall}>{formatPrice(item.sellingPrice)}</Text>
            {item.offerPercent > 0 ? (
              <Text style={styles.productOfferSmall}>{`${item.offerPercent}% OFF`}</Text>
            ) : null}
            </>
          ) : (
            <Text style={styles.productPriceHint}>Select size for price</Text>
          )}
        </View>
        {showAddButton && onAddToCart ? (
          <View style={styles.productActionButtonsRow}>
            <TouchableOpacity style={[styles.addButton, compact && styles.addButtonCompact, styles.productActionSplit]} onPress={onAddToCart}>
              <Text style={styles.addButtonText}>Add to Cart</Text>
            </TouchableOpacity>
            {onBuyWhatsApp ? (
              <TouchableOpacity style={[styles.whatsappMiniButton, compact && styles.addButtonCompact]} onPress={onBuyWhatsApp}>
                <Text style={styles.whatsappMiniButtonText}>WhatsApp</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        ) : null}
      </View>
      </TouchableOpacity>
    </View>
  );
});
