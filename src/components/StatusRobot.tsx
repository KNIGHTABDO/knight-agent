import type { ReactElement } from "react";
import type { PaneStatus } from "../types";
import { paneColor } from "../lib/names";

interface StatusRobotProps {
  status: PaneStatus;
  name: string;
}

// 8x8 symmetric "space invader" pixel grid (1 = filled)
const INVADER: number[][] = [
  [0, 0, 1, 0, 0, 1, 0, 0],
  [0, 0, 0, 1, 1, 0, 0, 0],
  [0, 1, 1, 1, 1, 1, 1, 0],
  [1, 1, 0, 1, 1, 0, 1, 1],
  [1, 1, 1, 1, 1, 1, 1, 1],
  [1, 0, 1, 1, 1, 1, 0, 1],
  [1, 0, 1, 0, 0, 1, 0, 1],
  [0, 0, 1, 0, 0, 1, 0, 0],
];

const CELL = 26 / 8;

export default function StatusRobot({ status, name }: StatusRobotProps) {
  const fill =
    status === "busy" ? "#38bdf8" : status === "exited" ? "#f87171" : paneColor(name);
  const cells: ReactElement[] = [];
  for (let y = 0; y < INVADER.length; y++) {
    for (let x = 0; x < INVADER[y].length; x++) {
      if (INVADER[y][x]) {
        cells.push(
          <rect
            key={`${x}-${y}`}
            x={x * CELL}
            y={y * CELL}
            width={CELL}
            height={CELL}
            fill={fill}
          />
        );
      }
    }
  }
  return (
    <svg
      className={`pane-status-robot${status === "busy" ? " pulse" : ""}`}
      width={26}
      height={26}
      viewBox="0 0 26 26"
      shapeRendering="crispEdges"
      role="img"
      aria-label={`${name} status: ${status}`}
    >
      {cells}
    </svg>
  );
}
