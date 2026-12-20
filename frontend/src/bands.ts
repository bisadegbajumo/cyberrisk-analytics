const colours = ["#448160", "#99b58a", "#e1b554", "#d88955", "#b95543"];
export function displayBands(ceilings: Record<string, number>) {
  let start = 0;
  return Object.entries(ceilings).map(([level, end], i) => {
    const band = {
      level,
      start,
      end,
      colour: colours[i],
      range: (start === 0 ? 0 : start + 1) + "–" + end,
    };
    start = end;
    return band;
  });
}
