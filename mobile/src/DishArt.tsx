import { useMemo } from 'react';
import { View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { DISHES } from './dishes';
import { Steam } from './motion';

/** One of the food drawings from the landing page. */
export function DishArt({ dish, size, steam }: { dish: string; size: number; steam?: boolean }) {
  const xml = useMemo(
    () =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" fill="none" stroke="#182232" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${DISHES[dish] ?? DISHES.claypot}</svg>`,
    [dish],
  );
  return (
    <View style={{ width: size, height: size }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {steam && <Steam size={size} />}
      <SvgXml xml={xml} width={size} height={size} />
    </View>
  );
}
