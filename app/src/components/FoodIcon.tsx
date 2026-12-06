import { useState } from 'react';
import { SvgXml } from 'react-native-svg';
import { Image, View } from 'react-native';
import { foodIcon, ICON_SVG, TILE_ICON } from '@/content/foodIcons';
import { FOOD_PHOTO } from '@/content/foodPhotos';
import type { Food, FoodGroup } from '@/content/foods';
import { useColors } from '@/theme/tokens';

// Colour picture beside a food or group name (Twemoji, CC BY 4.0, credited on the Food page). The name next to it stays the accessible name, so this is hidden from screen readers.
export function FoodIcon({ food, tile, size = 48 }: { food?: Pick<Food, 'name' | 'group' | 'sub'> & { id?: string }; tile?: FoodGroup; size?: number }) {
  const color = useColors();
  const [photoFailed, setPhotoFailed] = useState(false);
  const photo = !tile && food && food.id && !photoFailed ? FOOD_PHOTO[food.id] : undefined;
  const key = tile ? TILE_ICON[tile] : food ? foodIcon(food).key : '';
  const xml = ICON_SVG[key];
  if (photo) {
    // Real photo where one is shipped (credit data is in content/foodPhotoData.ts, not shown); any load error falls back to the icon below.
    return (
      <View accessible={false} importantForAccessibility="no-hide-descendants" aria-hidden
        style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color.surface, borderWidth: 1, borderColor: color.border, overflow: 'hidden', flexShrink: 0 }}>
        <Image source={photo} style={{ width: size, height: size }} resizeMode="cover" onError={() => setPhotoFailed(true)} accessible={false} />
      </View>
    );
  }
  if (!xml) return null;
  const inner = Math.round(size * 0.74);
  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants" aria-hidden
      style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color.surface, borderWidth: 1, borderColor: color.border, alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
      <SvgXml xml={xml} width={inner} height={inner} />
    </View>
  );
}
