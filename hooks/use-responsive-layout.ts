import { useWindowDimensions } from 'react-native';

import { Layout } from '@/constants/theme';

const HEADER_TITLE_SIZE = 20;
const HEADER_TITLE_MAX_SCALE = 1.4;

export function useResponsiveLayout() {
  const { width, height, fontScale } = useWindowDimensions();
  const isNarrow = width < Layout.compactBreakpoint || fontScale > 1.3;
  const isMedium = width >= Layout.mediumBreakpoint;

  return {
    width,
    height,
    fontScale,
    isNarrow,
    isMedium,
    gutter: isMedium ? Layout.mediumGutter : Layout.compactGutter,
    /** O cabeçalho tem altura fixa: limita a ampliação do título para ele não ser cortado. */
    headerTitleSize: HEADER_TITLE_SIZE * Math.min(1, HEADER_TITLE_MAX_SCALE / fontScale),
    contentWidth: Math.min(width, Layout.maxContentWidth),
  };
}
