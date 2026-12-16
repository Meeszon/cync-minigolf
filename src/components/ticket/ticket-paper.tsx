import { memo, useMemo, type ReactNode } from 'react';
import Svg, { ClipPath, Defs, G, Path, Rect } from 'react-native-svg';

import { shadowLayers, ticketOutline, type TicketShadow, type TicketShape } from './ticket-shape';

interface TicketPaperProps {
  shape: TicketShape;
  shadow: TicketShadow;
  paper: string;
  print: string;
  children?: ReactNode;
}

export const TicketPaper = memo(function TicketPaper({
  shape,
  shadow,
  paper,
  print,
  children,
}: TicketPaperProps) {
  const margin = Math.ceil(1.5 * shadow.blur + Math.abs(shadow.y));
  const layers = useMemo(
    () =>
      shadowLayers(shadow).map(({ inset, opacity }) => ({
        d: ticketOutline(shape, inset),
        opacity,
      })),
    [shadow, shape],
  );
  return (
    <Svg
      width={shape.width + 2 * margin}
      height={shape.height + 2 * margin}
      style={{ position: 'absolute', left: -margin, top: -margin }}
    >
      <Defs>
        <ClipPath id="ticket">
          <Path d={ticketOutline(shape)} clipRule="evenodd" />
        </ClipPath>
      </Defs>
      <G transform={`translate(${margin} ${margin})`}>
        <G transform={`translate(0 ${shadow.y})`}>
          {layers.map(({ d, opacity }) => (
            <Path key={d} d={d} fillRule="evenodd" fill="black" fillOpacity={opacity} />
          ))}
        </G>
        <G clipPath="url(#ticket)">
          <Rect width={shape.width} height={shape.height} fill={paper} />
          <Rect width={shape.stub} height={shape.height} fill={print} />
        </G>
        {children}
      </G>
    </Svg>
  );
});
