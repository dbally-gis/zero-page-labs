export const PRACTICE_BIOMES={
  grassland:{name:'Sunny grassland',banks:0x8c9a64,trees:0x5e7952,trunks:0x786948,sky:0x529bc5,horizon:0xd9e8e8,treeScale:.68},
  woodland:{name:'Pine woodland',banks:0x617348,trees:0x365b3b,trunks:0x5d4937,sky:0x588eae,horizon:0xc9dcce,treeScale:1.24},
  desert:{name:'High desert',banks:0xc59160,trees:0x737d4f,trunks:0x927251,sky:0x468fb9,horizon:0xe7d8ba,treeScale:0},
  alpine:{name:'Alpine valley',banks:0xa0a09a,trees:0x456451,trunks:0x726f64,sky:0x619cbd,horizon:0xcbdcdf,treeScale:.94},
};
const winter={banks:0xe8f1ee,trees:0x527770,trunks:0x746f61,sky:0x427fa6,horizon:0xc9d7db,treeScale:1};
export const DEFAULT_BIOME='grassland';
export function practiceBiome(id,surface){
  return surface==='snow'||surface==='ice'?winter:PRACTICE_BIOMES[id]??PRACTICE_BIOMES[DEFAULT_BIOME];
}
