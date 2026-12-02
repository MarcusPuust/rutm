import Svg, { Circle, Path } from 'react-native-svg';
import { colors } from '@/theme';

export function Logo({ size = 96 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="240 240 1120 1120">
      <Circle cx={800} cy={800} r={560} fill={colors.ink} />
      <Path
        d="M564 556H892C970 556 1027 618 1027 698C1027 768 975 825 901 834L1049 1028Q1055 1044 1043 1044H940Q922 1042 911 1028L717 769A17 17 0 0 0 690 786L733 840V1044H609V820A83 83 0 0 1 692 737H866A34 34 0 0 0 866 668H564Z"
        fill={colors.accent}
      />
    </Svg>
  );
}
