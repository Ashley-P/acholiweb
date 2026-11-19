const registryIds = ['scenario', 'population', 'extended-family'] as const;
export type RegistryId = (typeof registryIds)[number];
export const isRegistryId = (value: unknown): value is RegistryId => registryIds.some(id => id === value);
export interface RegistryDescriptor {
  id: RegistryId; label: string; description: string; baselineVersion: string; baselinePeople: number;
}
export interface RegistrySelection {
  activeId: RegistryId; epoch: string; registries: RegistryDescriptor[];
}
export interface ScenarioGuideEntry {
  id: string; title: string; actorId: string; startingState: string; steps: string[]; expected: string;
}
