import React from 'react';
import {FlatList, Image, Platform, Text, TouchableOpacity, View} from 'react-native';
import {ShimmerBlock} from '../components/ShimmerBlock';
import {buildImageSource, formatPrice, getCategoryLabel} from '../services/productService';
import {styles} from '../styles/appStyles';
import {Language, Product} from '../types/app';

type CategoryTileItem = Product & {
  __filler?: boolean;
};

type CategoryScreenProps = {
  category: string;
  title?: string;
  language: Language;
  products: Product[];
  loading?: boolean;
  emptyText: string;
  onOpenProduct: (product: Product) => void;
  onBuyWhatsApp?: (product: Product) => void;
  isWishlistActive: (productId: string) => boolean;
  onToggleWishlist: (product: Product) => void;
};

const CategoryTile = React.memo(function CategoryTile({
  item,
  onOpenProduct,
  onBuyWhatsApp,
  wishlistActive,
  onToggleWishlist,
}: {
  item: Product;
  onOpenProduct: (product: Product) => void;
  onBuyWhatsApp?: (product: Product) => void;
  wishlistActive: boolean;
  onToggleWishlist: (product: Product) => void;
}) {
  const primaryImage = item.images[0] || '';
  const hideCatalogPrice = item.category === 'Mattresses';
  const [imageError, setImageError] = React.useState(false);
  const [imageLoaded, setImageLoaded] = React.useState(false);

  React.useEffect(() => {
    setImageError(false);
    setImageLoaded(false);
  }, [item.id, primaryImage]);

  return (
    <TouchableOpacity style={styles.categoryTileCard} activeOpacity={0.92} onPress={() => onOpenProduct(item)}>
      <TouchableOpacity
        style={styles.categoryWishlistButton}
        onPress={() => onToggleWishlist(item)}
        hitSlop={{top: 6, bottom: 6, left: 6, right: 6}}>
        <Text style={[styles.productWishlistIcon, wishlistActive && styles.productWishlistIconActive]}>
          {wishlistActive ? '♥' : '♡'}
        </Text>
      </TouchableOpacity>
      {!imageError && primaryImage ? (
        <Image
          source={buildImageSource(primaryImage, 'thumb')}
          style={styles.categoryTileImage}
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
        <View style={[styles.categoryTileImage, styles.productImageFallback]} />
      )}
      {!imageLoaded ? <ShimmerBlock style={styles.categoryTileImageShimmer} /> : null}
      <View style={styles.categoryTileBody}>
        <Text style={styles.categoryTileName} numberOfLines={2}>
          {item.name}
        </Text>
        <View style={styles.categoryTilePriceBlock}>
          {!hideCatalogPrice ? (
            <>
            <Text style={styles.productMrpSmall}>{formatPrice(item.mrp)}</Text>
            <Text style={styles.productPriceSmall}>{formatPrice(item.sellingPrice)}</Text>
            {item.offerPercent > 0 ? (
              <Text style={styles.productOfferSmall}>{`${item.offerPercent}% OFF`}</Text>
            ) : null}
            </>
          ) : (
            <Text style={styles.productPriceHint}>Size-based price</Text>
          )}
        </View>
        <View style={styles.categoryTileActionRow}>
          <TouchableOpacity style={styles.categoryTileBuyNowButton} onPress={() => onOpenProduct(item)}>
            <Text style={styles.categoryTileBuyNowText}>Buy Now</Text>
          </TouchableOpacity>
          {onBuyWhatsApp ? (
            <TouchableOpacity style={styles.categoryTileWhatsappButton} onPress={() => onBuyWhatsApp(item)}>
              <Text style={styles.categoryTileWhatsappText}>WhatsApp</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>
    </TouchableOpacity>
  );
});

export function CategoryScreen({
  category,
  title,
  language,
  products,
  loading = false,
  emptyText,
  onOpenProduct,
  onBuyWhatsApp,
  isWishlistActive,
  onToggleWishlist,
}: CategoryScreenProps) {
  const gridData = React.useMemo(() => {
    const baseProducts = Array.isArray(products) ? products : [];
    const base = [...baseProducts] as CategoryTileItem[];
    const remainder = base.length % 3;
    if (remainder === 1) {
      base.push(
        {id: '__filler_1', __filler: true} as CategoryTileItem,
        {id: '__filler_2', __filler: true} as CategoryTileItem,
      );
    } else if (remainder === 2) {
      base.push({id: '__filler_1', __filler: true} as CategoryTileItem);
    }
    return base;
  }, [products]);
  const CARD_ROW_HEIGHT = 300;
  const HEADER_HEIGHT = 52;

  const renderItem = React.useCallback(
    ({item}: {item: CategoryTileItem}) =>
      item.__filler ? (
        <View style={styles.gridThirdWrap} />
      ) : (
        <View style={styles.gridThirdWrap}>
          <CategoryTile
            item={item}
            onOpenProduct={onOpenProduct}
            onBuyWhatsApp={onBuyWhatsApp}
            wishlistActive={isWishlistActive(item.id)}
            onToggleWishlist={onToggleWishlist}
          />
        </View>
      ),
    [isWishlistActive, onBuyWhatsApp, onOpenProduct, onToggleWishlist],
  );

  const getItemLayout = React.useCallback(
    (_: ArrayLike<Product> | null | undefined, index: number) => {
      const rowIndex = Math.floor(index / 3);
      return {
        length: CARD_ROW_HEIGHT,
        offset: HEADER_HEIGHT + rowIndex * CARD_ROW_HEIGHT,
        index,
      };
    },
    [],
  );

  return (
    <FlatList
      style={styles.flexOne}
      contentContainerStyle={styles.screenContent}
      showsVerticalScrollIndicator={false}
      ListHeaderComponent={<Text style={styles.sectionTitle}>{title || getCategoryLabel(category, language)}</Text>}
      data={gridData}
      numColumns={3}
      keyExtractor={item => item.id}
      initialNumToRender={6}
      maxToRenderPerBatch={6}
      windowSize={5}
      updateCellsBatchingPeriod={16}
      removeClippedSubviews={Platform.OS === 'android'}
      getItemLayout={getItemLayout}
      ListEmptyComponent={
        loading ? (
          <View style={styles.skeletonGridWrap}>
            {Array.from({length: 6}).map((_, index) => (
              <View key={index} style={styles.gridThirdWrap}>
                <View style={styles.categorySkeletonCard}>
                  <ShimmerBlock style={styles.categorySkeletonImage} />
                  <View style={styles.categorySkeletonBody}>
                    <ShimmerBlock style={styles.categorySkeletonLineLong} />
                    <ShimmerBlock style={styles.categorySkeletonLineShort} />
                    <ShimmerBlock style={styles.categorySkeletonPrice} />
                    <ShimmerBlock style={styles.categorySkeletonButton} />
                  </View>
                </View>
              </View>
            ))}
          </View>
        ) : (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyStateIcon}>🔎</Text>
            <Text style={styles.emptyText}>{emptyText}</Text>
          </View>
        )
      }
      columnWrapperStyle={styles.categoryGridRow}
      renderItem={renderItem}
    />
  );
}
