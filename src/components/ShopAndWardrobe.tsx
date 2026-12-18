import { useState } from 'react';
import { ArrowLeft, Check, Lock, Music2, Sparkles, Wrench } from 'lucide-react';
import { audioEngine } from '../game/audio';
import {
  AudioUpgrades,
  BRASS_PALETTES,
  BrassFinishId,
  HAT_OPTIONS,
  HatId,
  HEROES,
  HeroAppearance,
  OUTFIT_PALETTES,
  OutfitId,
  PlayerSaveData,
  UPGRADE_CATALOG,
} from '../game/types';
import { CharacterPreview } from './CharacterPreview';

interface ShopAndWardrobeProps {
  save: PlayerSaveData;
  unlockedHats: HatId[];
  onBuyHat: (hat: HatId, cost: number, slot: 1 | 2) => void;
  onUpdateAppearance: (slot: 1 | 2, next: HeroAppearance) => void;
  onBuyUpgrade: (key: keyof AudioUpgrades, cost: number) => void;
  onBack: () => void;
}

export function ShopAndWardrobe({
  save,
  unlockedHats,
  onBuyHat,
  onUpdateAppearance,
  onBuyUpgrade,
  onBack,
}: ShopAndWardrobeProps) {
  const [tab, setTab] = useState<'wardrobe' | 'upgrades'>('wardrobe');
  const [activeSlot, setActiveSlot] = useState<1 | 2>(1);
  const [testingSound, setTestingSound] = useState(false);

  const heroId = activeSlot === 1 ? save.selectedP1Hero : save.selectedP2Hero;
  const hero = HEROES[heroId];
  const appearance = activeSlot === 1 ? save.p1Appearance : save.p2Appearance;

  const triggerSoundTest = () => {
    setTestingSound(true);
    audioEngine.playInstrumentBlast(hero.projectileStyle, hero.defaultPitch, 'PERFECT');
    window.setTimeout(() => setTestingSound(false), 380);
  };

  return (
    <div className="min-h-screen bg-[#0d0b1a] text-[#f5f0e6] flex flex-col">
      <header className="border-b border-[#2b254a] bg-[#131026] px-4 sm:px-6 py-3.5 sm:py-4">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3 sm:gap-6">
          <button
            onClick={onBack}
            className="inline-flex items-center gap-2 text-sm font-medium text-amber-300 hover:text-amber-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            Powrót
          </button>

          <div className="flex items-center gap-1 p-1 bg-[#0d0b1a] border border-[#2f2854] rounded-lg order-3 sm:order-2 w-full sm:w-auto">
            <button
              onClick={() => setTab('wardrobe')}
              className={`flex-1 sm:flex-initial justify-center px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 sm:gap-2 ${
                tab === 'wardrobe'
                  ? 'bg-amber-500 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Sparkles className="w-4 h-4" />
              Garderoba Postaci
            </button>
            <button
              onClick={() => setTab('upgrades')}
              className={`flex-1 sm:flex-initial justify-center px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 sm:gap-2 ${
                tab === 'upgrades'
                  ? 'bg-amber-500 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Wrench className="w-4 h-4" />
              Warsztat Audio
            </button>
          </div>

          <div className="text-right shrink-0 order-2 sm:order-3">
            <div className="text-[11px] sm:text-xs text-slate-400">Twoje Decybele</div>
            <div className="font-mono-num text-base sm:text-lg font-bold text-amber-400">{save.decibels} dB</div>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {tab === 'wardrobe' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Live Preview */}
            <div className="lg:col-span-4 arcade-panel rounded-xl p-6 flex flex-col items-center">
              <div className="flex items-center gap-2 w-full mb-4 bg-[#0d0b1a] p-1 rounded-lg border border-[#2c264f]">
                <button
                  onClick={() => setActiveSlot(1)}
                  className={`flex-1 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    activeSlot === 1 ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Gracz 1 ({HEROES[save.selectedP1Hero].name})
                </button>
                <button
                  onClick={() => setActiveSlot(2)}
                  className={`flex-1 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    activeSlot === 2 ? 'bg-sky-400 text-slate-950' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Gracz 2 ({HEROES[save.selectedP2Hero].name})
                </button>
              </div>

              <div className="w-full py-6 bg-[#0d0b1a] border border-[#2c264f] rounded-lg flex flex-col items-center justify-center">
                <CharacterPreview
                  heroId={heroId}
                  appearance={appearance}
                  width={180}
                  height={180}
                  scale={3.8}
                  blowing={testingSound}
                />
                <h2 className="font-pixel text-2xl text-amber-300 mt-3">{hero.name}</h2>
                <p className="text-xs text-slate-400 mt-0.5">{hero.instrument}</p>
              </div>

              <button
                onClick={triggerSoundTest}
                className="mt-4 w-full py-2.5 px-4 rounded-lg bg-[#27214a] hover:bg-[#352d63] text-amber-200 text-sm font-semibold arcade-btn cursor-pointer inline-flex items-center justify-center gap-2"
              >
                <Music2 className="w-4 h-4" />
                Przetestuj brzmienie
              </button>
            </div>

            {/* Right Customization Controls */}
            <div className="lg:col-span-8 space-y-8">
              {/* Hats */}
              <section>
                <h3 className="font-pixel text-xl text-white mb-1">Nakrycie głowy</h3>
                <p className="text-sm text-slate-400 mb-4">
                  Dodaj komiczny akcent swojej postaci — widoczny na scenie w trybie solo i co-op.
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {HAT_OPTIONS.map((h) => {
                    const isUnlocked = h.cost === 0 || unlockedHats.includes(h.id);
                    const isEquipped = appearance.hat === h.id;
                    const canAfford = save.decibels >= h.cost;

                    return (
                      <button
                        key={h.id}
                        onClick={() => {
                          if (isUnlocked) {
                            onUpdateAppearance(activeSlot, { ...appearance, hat: h.id });
                            audioEngine.playPickup();
                          } else if (canAfford) {
                            onBuyHat(h.id, h.cost, activeSlot);
                            audioEngine.playFanfare();
                          }
                        }}
                        disabled={!isUnlocked && !canAfford}
                        className={`p-3.5 rounded-lg border text-left transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                          isEquipped
                            ? 'bg-amber-500/15 border-amber-400 text-amber-200'
                            : 'bg-[#16132b] border-[#2e2752] hover:border-amber-400/50 text-slate-200'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold truncate">{h.name}</span>
                          {isEquipped ? (
                            <Check className="w-4 h-4 text-amber-400 shrink-0" />
                          ) : !isUnlocked ? (
                            <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          ) : null}
                        </div>
                        <div className="text-xs mt-1 font-mono-num text-slate-400">
                          {isUnlocked ? (isEquipped ? 'Założono' : 'Odblokowano') : `Odblokuj: ${h.cost} dB`}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Outfit Colors */}
              <section>
                <h3 className="font-pixel text-xl text-white mb-3">Kolor stroju</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {(Object.keys(OUTFIT_PALETTES) as OutfitId[]).map((oid) => {
                    const pal = OUTFIT_PALETTES[oid];
                    const active = appearance.outfit === oid;
                    return (
                      <button
                        key={oid}
                        onClick={() => {
                          onUpdateAppearance(activeSlot, { ...appearance, outfit: oid });
                          audioEngine.playPickup();
                        }}
                        className={`p-3 rounded-lg border flex items-center gap-3 transition-colors cursor-pointer ${
                          active
                            ? 'bg-amber-500/15 border-amber-400 text-white'
                            : 'bg-[#16132b] border-[#2e2752] hover:border-slate-500 text-slate-300'
                        }`}
                      >
                        <span
                          className="w-6 h-6 rounded border border-white/20 shrink-0"
                          style={{
                            background: `linear-gradient(135deg, ${pal.primary} 50%, ${pal.accent} 50%)`,
                          }}
                        />
                        <span className="text-sm font-medium truncate">{pal.name}</span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Instrument Brass Finish */}
              <section>
                <h3 className="font-pixel text-xl text-white mb-3">Wykończenie instrumentu</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {(Object.keys(BRASS_PALETTES) as BrassFinishId[]).map((bid) => {
                    const br = BRASS_PALETTES[bid];
                    const active = appearance.brassFinish === bid;
                    return (
                      <button
                        key={bid}
                        onClick={() => {
                          onUpdateAppearance(activeSlot, { ...appearance, brassFinish: bid });
                          audioEngine.playPickup();
                        }}
                        className={`p-3 rounded-lg border flex items-center gap-3 transition-colors cursor-pointer ${
                          active
                            ? 'bg-amber-500/15 border-amber-400 text-white'
                            : 'bg-[#16132b] border-[#2e2752] hover:border-slate-500 text-slate-300'
                        }`}
                      >
                        <span
                          className="w-6 h-6 rounded border border-white/25 shrink-0"
                          style={{
                            background: `linear-gradient(135deg, ${br.light} 20%, ${br.main} 60%, ${br.dark} 100%)`,
                          }}
                        />
                        <span className="text-sm font-medium truncate">{br.name}</span>
                      </button>
                    );
                  })}
                </div>
              </section>
            </div>
          </div>
        ) : (
          <div className="max-w-4xl mx-auto">
            <div className="mb-6">
              <h2 className="font-pixel text-3xl text-amber-300">Warsztat Sprzętu Audio</h2>
              <p className="text-sm text-slate-300 mt-1">
                Wydawaj zdobyte Decybele (dB) na wzmacniacze, subwoofery i korektory rytmu. Ulepszenia działają dla wszystkich wybranych muzyków!
              </p>
            </div>

            <div className="space-y-4">
              {UPGRADE_CATALOG.map((item) => {
                const level = save.upgrades[item.key];
                const isMax = level >= item.maxLevel;
                const cost = item.baseCost + level * 55;
                const canAfford = save.decibels >= cost;

                return (
                  <div
                    key={item.key}
                    className="arcade-panel rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline gap-3">
                        <h3 className="font-pixel text-xl text-white">{item.name}</h3>
                        <span className="text-xs font-mono-num text-amber-400">
                          Poziom {level}/{item.maxLevel} · {item.effectPerLevel}
                        </span>
                      </div>
                      <p className="text-sm text-slate-400 mt-1">{item.desc}</p>

                      {/* Clean level progress blocks */}
                      <div className="flex items-center gap-1.5 mt-3">
                        {Array.from({ length: item.maxLevel }).map((_, i) => (
                          <div
                            key={i}
                            className={`h-2.5 w-10 rounded-xs ${
                              i < level ? 'bg-amber-400' : 'bg-[#262045]'
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    <button
                      onClick={() => {
                        if (!isMax && canAfford) {
                          onBuyUpgrade(item.key, cost);
                          audioEngine.playFanfare();
                        }
                      }}
                      disabled={isMax || !canAfford}
                      className={`px-5 py-2.5 rounded-lg text-sm font-semibold arcade-btn whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed ${
                        isMax
                          ? 'bg-emerald-900/50 text-emerald-300 border border-emerald-700'
                          : canAfford
                          ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                          : 'bg-[#231e3d] text-slate-500'
                      }`}
                    >
                      {isMax ? 'Maksymalny poziom' : `Ulepsz (${cost} dB)`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
