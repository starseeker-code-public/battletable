import type { BaseSize, Faction, TerrainKind } from "@/types/board";

export interface UnitPreset {
  name: string;
  baseSize: BaseSize;
  movement: number;
  toughness: number;
  save: number;
  wounds: number;
}

export const FACTION_UNITS: Record<Faction, UnitPreset[]> = {
  votann: [
    { name: "Hearthkyn Warriors", baseSize: "32mm-round", movement: 5, toughness: 5, save: 4, wounds: 2 },
    { name: "Einhyr Hearthguard", baseSize: "40mm-round", movement: 4, toughness: 5, save: 2, wounds: 3 },
    { name: "Cthonian Beserks", baseSize: "32mm-round", movement: 6, toughness: 5, save: 4, wounds: 2 },
    { name: "Kâhl", baseSize: "32mm-round", movement: 5, toughness: 5, save: 2, wounds: 5 },
    { name: "Hekaton Land Fortress", baseSize: "170x105-oval", movement: 8, toughness: 12, save: 2, wounds: 22 },
    { name: "Sagitaur", baseSize: "130mm-oval", movement: 10, toughness: 9, save: 3, wounds: 10 },
  ],
  custodes: [
    { name: "Custodian Guard", baseSize: "40mm-round", movement: 6, toughness: 7, save: 2, wounds: 3 },
    { name: "Allarus Custodians", baseSize: "40mm-round", movement: 5, toughness: 7, save: 2, wounds: 4 },
    { name: "Trajann Valoris", baseSize: "40mm-round", movement: 6, toughness: 7, save: 2, wounds: 7 },
    { name: "Caladius Grav-tank", baseSize: "170x105-oval", movement: 12, toughness: 11, save: 2, wounds: 14 },
  ],
  "ad-mech": [
    { name: "Skitarii Rangers", baseSize: "25mm-round", movement: 6, toughness: 3, save: 4, wounds: 1 },
    { name: "Skitarii Vanguard", baseSize: "25mm-round", movement: 6, toughness: 3, save: 4, wounds: 1 },
    { name: "Kataphron Destroyers", baseSize: "60mm-oval", movement: 5, toughness: 6, save: 3, wounds: 4 },
    { name: "Tech-priest Dominus", baseSize: "40mm-round", movement: 5, toughness: 6, save: 2, wounds: 6 },
    { name: "Onager Dunecrawler", baseSize: "100mm-round", movement: 8, toughness: 9, save: 3, wounds: 11 },
  ],
  tau: [
    { name: "Fire Warriors (Strike)", baseSize: "25mm-round", movement: 6, toughness: 3, save: 4, wounds: 1 },
    { name: "Crisis Battlesuits", baseSize: "60mm-oval", movement: 10, toughness: 5, save: 3, wounds: 5 },
    { name: "Broadside Battlesuit", baseSize: "60mm-oval", movement: 5, toughness: 6, save: 2, wounds: 8 },
    { name: "Riptide Battlesuit", baseSize: "100mm-round", movement: 10, toughness: 9, save: 2, wounds: 14 },
    { name: "Hammerhead Gunship", baseSize: "170x105-oval", movement: 10, toughness: 9, save: 3, wounds: 13 },
  ],
  "other-imperium": [
    { name: "Space Marine Intercessors", baseSize: "32mm-round", movement: 6, toughness: 4, save: 3, wounds: 2 },
    { name: "Astra Militarum Guardsmen", baseSize: "25mm-round", movement: 6, toughness: 3, save: 5, wounds: 1 },
    { name: "Imperial Knight", baseSize: "170x105-oval", movement: 10, toughness: 12, save: 3, wounds: 22 },
  ],
  "other-xenos": [
    { name: "Termagants", baseSize: "25mm-round", movement: 7, toughness: 3, save: 5, wounds: 1 },
    { name: "Necron Warriors", baseSize: "32mm-round", movement: 5, toughness: 4, save: 4, wounds: 1 },
    { name: "Aeldari Guardians", baseSize: "32mm-round", movement: 7, toughness: 3, save: 4, wounds: 1 },
    { name: "Ork Boyz", baseSize: "32mm-round", movement: 6, toughness: 5, save: 6, wounds: 1 },
  ],
};

export const TERRAIN_KIND_OPTIONS: Array<{ value: TerrainKind; label: string }> = [
  { value: "ruin", label: "Ruin" },
  { value: "wood", label: "Wood / Forest" },
  { value: "hill", label: "Hill" },
  { value: "wall", label: "Wall" },
  { value: "hedge", label: "Hedge" },
  { value: "obstacle", label: "Obstacle" },
  { value: "barricade", label: "Barricade" },
  { value: "objective-marker", label: "Objective marker" },
  { value: "deployment-zone", label: "Deployment zone" },
  { value: "no-mans-land", label: "No man's land" },
];
