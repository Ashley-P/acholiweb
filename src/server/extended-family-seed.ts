type Person = { number: number; year: number | null; child: boolean };
type Family = { parent: Person; coParent?: Person; children: Person[]; spouses: boolean };

// The 2022 Uganda DHS gives regional anchors of 7.1 children ever born
// to women aged 40–49 and 5.2 period fertility. These are fixture weights,
// with deliberately wide cases for testing, rather than survey distributions.
const olderSizes = [2, 3, 4, 5, 6, 6, 7, 7, 7, 8, 8, 9, 10, 12];
const recentSizes = [1, 2, 3, 3, 4, 4, 5, 5, 5, 6, 6, 7, 8, 9, 11];
const intermediateCohorts = [8, 24, 68, 150, 325, 570, 1060];
const connectedPeople = 4930;
const isolatedPeople = 50;

export function extendedFamilySeed() {
  const people: Person[] = [];
  const families: Family[] = [];
  let randomState = 413;
  function pick(length: number) {
    randomState = (Math.imul(randomState, 1664525) + 1013904223) >>> 0;
    return Math.floor(randomState / 0x100000000 * length);
  }
  function person(generation: number) {
    const year = 1812 + generation * 25 + pick(7) - 3;
    const item = { number: 21 + people.length, year: year < 1900 ? null : year, child: generation === 8 };
    people.push(item);
    return item;
  }

  let previous = [person(0)];
  for (let generation = 1; generation <= 8; generation++) {
    for (let i = previous.length - 1; i > 0; i--) {
      const other = pick(i + 1);
      [previous[i], previous[other]] = [previous[other], previous[i]];
    }
    const next: Person[] = [];
    const sizes = generation <= 6 ? olderSizes : recentSizes;
    for (const parent of previous) {
      const room = connectedPeople - people.length;
      const remaining = generation === 8 ? room : intermediateCohorts[generation - 1] - next.length;
      if (!remaining) break;
      const coParent = remaining > 1 && (generation === 1 || pick(5) > 0) ? person(generation - 1) : undefined;
      const capacity = generation === 8 && coParent ? remaining - 1 : remaining;
      const count = Math.min(capacity, generation === 1 ? 8 : sizes[pick(sizes.length)]);
      const children = Array.from({ length: count }, () => person(generation));
      const spouses = Boolean(coParent && parent.year && coParent.year && pick(3) !== 0);
      next.push(...children);
      families.push({ parent, coParent, children, spouses });
    }
    if (generation < 8 && next.length !== intermediateCohorts[generation - 1]) {
      throw new Error('The extended family fixture did not fill a generation.');
    }
    previous = next;
  }
  if (people.length !== connectedPeople) throw new Error('The extended family fixture did not reach its population target.');
  for (let i = 0; i < isolatedPeople; i++) person(4 + i % 5);
  return { people, families };
}
