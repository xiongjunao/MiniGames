import React from 'react';
import { WokRuntimeData } from '../types';

// High-Detail Pixel-Art SVG Sprites (32px~64px pixel grids, Deep Space Pawnshop inspired shading & outlines)

export const ItemSprite: React.FC<{
  defId: string;
  size?: number;
  fillBox?: boolean;
  wok?: WokRuntimeData;
  fillRatio?: number;
  vertical?: boolean;
  className?: string;
}> = ({ defId, size = 40, fillBox = false, wok, fillRatio = 1, vertical = false, className = '' }) => {
  const dim = (w: number, h: number) =>
    fillBox
      ? { width: '100%' as const, height: '100%' as const, preserveAspectRatio: 'xMidYMid meet' as const }
      : { width: w, height: h };

  switch (defId) {
    case 'greens':
      // Slender, refined single bok choy stalk (2x1, 48x24 high-detail pixel art!)
      return (
        <svg {...dim(size * 1.8, size * 0.9)} viewBox="0 0 48 24" shapeRendering="crispEdges" className={className}>
          {/* Subtle underside shadow */}
          <rect x="6" y="16" width="34" height="2" fill="#131017" opacity="0.45" />
          {/* Dark organic outline */}
          <rect x="3" y="9" width="14" height="6" fill="#1A291C" />
          <rect x="2" y="10" width="2" height="4" fill="#1A291C" />
          <rect x="14" y="7" width="14" height="10" fill="#16291A" />
          <rect x="24" y="5" width="18" height="14" fill="#142617" />
          <rect x="40" y="7" width="5" height="10" fill="#142617" />
          <rect x="44" y="9" width="2" height="6" fill="#142617" />

          {/* Slender crisp white-jade root & stalk */}
          <rect x="3" y="10" width="5" height="4" fill="#C4D6BC" />
          <rect x="4" y="11" width="11" height="2" fill="#F2F9ED" />
          <rect x="6" y="10" width="10" height="1" fill="#E1F0D8" />
          <rect x="6" y="13" width="11" height="1" fill="#A9C49E" />
          {/* Mid stalk transition */}
          <rect x="15" y="9" width="9" height="6" fill="#70B566" />
          <rect x="15" y="10" width="11" height="4" fill="#C8E8B5" />
          <rect x="16" y="11" width="14" height="2" fill="#EBF7DF" />

          {/* Layered slender emerald leaves */}
          {/* Top slender leaf lobe */}
          <rect x="22" y="6" width="16" height="4" fill="#326E38" />
          <rect x="25" y="6" width="15" height="3" fill="#4C994B" />
          <rect x="28" y="7" width="11" height="1" fill="#82D46E" />
          {/* Bottom slender leaf lobe */}
          <rect x="22" y="14" width="16" height="4" fill="#2A5E31" />
          <rect x="25" y="14" width="14" height="3" fill="#3E8540" />
          <rect x="28" y="15" width="9" height="1" fill="#6BC25D" />
          {/* Center main leaf */}
          <rect x="24" y="9" width="18" height="6" fill="#469145" />
          <rect x="27" y="8" width="16" height="8" fill="#5CB354" />
          <rect x="31" y="9" width="12" height="6" fill="#72C963" />
          <rect x="41" y="10" width="4" height="4" fill="#4B9949" />
          {/* Central bright vein & dew highlight */}
          <rect x="26" y="11" width="14" height="2" fill="#B5ED9A" />
          <rect x="29" y="11" width="8" height="1" fill="#E5FAD2" />
          <rect x="33" y="8" width="2" height="1" fill="#C9F5B0" />
          <rect x="37" y="14" width="2" height="1" fill="#9AE084" />
        </svg>
      );

    case 'egg':
      // Crisp 1x1 fresh morning egg (24x24 pixel art)
      return (
        <svg {...dim(size, size)} viewBox="0 0 24 24" shapeRendering="crispEdges" className={className}>
          <rect x="6" y="20" width="12" height="2" fill="#120F17" opacity="0.5" />
          {/* Dark egg silhouette */}
          <rect x="8" y="3" width="8" height="2" fill="#2E2014" />
          <rect x="6" y="5" width="12" height="4" fill="#2E2014" />
          <rect x="5" y="9" width="14" height="8" fill="#2E2014" />
          <rect x="6" y="17" width="12" height="3" fill="#2E2014" />
          <rect x="8" y="20" width="8" height="1" fill="#2E2014" />
          {/* Warm cream-apricot farm shell */}
          <rect x="8" y="4" width="8" height="2" fill="#E8C289" />
          <rect x="7" y="6" width="10" height="4" fill="#F2D19B" />
          <rect x="6" y="10" width="12" height="7" fill="#E8C289" />
          <rect x="7" y="17" width="10" height="2" fill="#CCA066" />
          {/* Right/bottom shading */}
          <rect x="14" y="8" width="3" height="9" fill="#C99B61" />
          <rect x="15" y="10" width="3" height="6" fill="#B5844A" />
          <rect x="8" y="18" width="8" height="1" fill="#A6743E" />
          {/* Specular gloss */}
          <rect x="8" y="6" width="3" height="4" fill="#FFF2D6" />
          <rect x="7" y="10" width="2" height="3" fill="#FFE8BD" />
          <rect x="9" y="7" width="1" height="2" fill="#FFFFFF" />
          {/* Tiny organic shell speckles */}
          <rect x="12" y="13" width="1" height="1" fill="#9E6E3B" />
          <rect x="10" y="15" width="1" height="1" fill="#9E6E3B" />
        </svg>
      );

    case 'shroom':
      // Single adorable 1x1 glowing star-mushroom (24x24 high-detail pixel art!)
      return (
        <svg {...dim(size, size)} viewBox="0 0 24 24" shapeRendering="crispEdges" className={className}>
          {/* Ground drop shadow */}
          <rect x="7" y="21" width="10" height="2" fill="#120F17" opacity="0.55" />
          {/* Stem outline & shading */}
          <rect x="8" y="12" width="8" height="9" fill="#1D222B" />
          <rect x="7" y="18" width="10" height="3" fill="#1D222B" />
          <rect x="9" y="13" width="6" height="7" fill="#D5DFE6" />
          <rect x="8" y="18" width="8" height="2" fill="#C4D1DB" />
          <rect x="10" y="13" width="2" height="7" fill="#F2F7FA" />
          <rect x="13" y="13" width="2" height="7" fill="#A0B1BF" />
          {/* Under-cap shadow & gills */}
          <rect x="5" y="11" width="14" height="3" fill="#1A222E" />
          <rect x="6" y="12" width="12" height="1" fill="#567285" />
          <rect x="8" y="12" width="1" height="1" fill="#8AA6B8" />
          <rect x="11" y="12" width="1" height="1" fill="#8AA6B8" />
          <rect x="14" y="12" width="1" height="1" fill="#8AA6B8" />

          {/* Rounded mushroom dome cap */}
          <rect x="7" y="3" width="10" height="2" fill="#152433" />
          <rect x="4" y="5" width="16" height="3" fill="#152433" />
          <rect x="3" y="8" width="18" height="4" fill="#152433" />
          {/* Cap rich gradient fill (Star-teal / sapphire bioluminescent) */}
          <rect x="7" y="4" width="10" height="2" fill="#3B82A8" />
          <rect x="5" y="6" width="14" height="3" fill="#2E6B8F" />
          <rect x="4" y="9" width="16" height="2" fill="#245373" />
          {/* Lit upper-left cap highlight */}
          <rect x="7" y="4" width="6" height="2" fill="#5BB0D9" />
          <rect x="5" y="6" width="7" height="2" fill="#4998C2" />
          {/* Glowing star-shroom spots */}
          <rect x="8" y="5" width="2" height="2" fill="#D4F4FF" />
          <rect x="14" y="6" width="3" height="2" fill="#B2E8FA" />
          <rect x="15" y="6" width="1" height="1" fill="#FFFFFF" />
          <rect x="6" y="9" width="2" height="1" fill="#9EDDF5" />
          <rect x="12" y="9" width="2" height="1" fill="#8AD1ED" />
        </svg>
      );

    case 'tomato':
      // Glossy 1x1 frost tomato (24x24 high-detail pixel art)
      return (
        <svg {...dim(size, size)} viewBox="0 0 24 24" shapeRendering="crispEdges" className={className}>
          <rect x="6" y="21" width="12" height="2" fill="#120F17" opacity="0.5" />
          {/* Outer dark silhouette */}
          <rect x="6" y="6" width="12" height="15" fill="#2B1114" />
          <rect x="4" y="8" width="16" height="11" fill="#2B1114" />
          <rect x="3" y="10" width="18" height="7" fill="#2B1114" />
          {/* Rich crimson body */}
          <rect x="6" y="7" width="12" height="13" fill="#C43531" />
          <rect x="4" y="9" width="16" height="9" fill="#D94540" />
          <rect x="5" y="8" width="12" height="8" fill="#E85851" />
          {/* Deep bottom-right shading */}
          <rect x="14" y="12" width="5" height="6" fill="#A32624" />
          <rect x="7" y="18" width="10" height="2" fill="#8C1E1C" />
          {/* Glossy specular highlight */}
          <rect x="6" y="9" width="4" height="3" fill="#FF9E99" />
          <rect x="7" y="9" width="2" height="2" fill="#FFE0DE" />
          <rect x="6" y="13" width="2" height="1" fill="#FF8A85" />
          {/* Crisp green calyx & stem */}
          <rect x="11" y="3" width="2" height="4" fill="#2E6332" />
          <rect x="11" y="3" width="1" height="3" fill="#59A653" />
          <rect x="7" y="6" width="10" height="2" fill="#3B7A3F" />
          <rect x="6" y="7" width="3" height="2" fill="#4E994D" />
          <rect x="15" y="7" width="3" height="2" fill="#326635" />
          <rect x="10" y="7" width="4" height="2" fill="#6AC261" />
        </svg>
      );

    case 'steak':
      // High-detail marbled prime steak (2x2, 36x36 pixel art)
      return (
        <svg {...dim(size, size)} viewBox="0 0 36 36" shapeRendering="crispEdges" className={className}>
          <rect x="5" y="31" width="26" height="3" fill="#120F17" opacity="0.5" />
          {/* Outer fat cap & silhouette */}
          <rect x="6" y="5" width="24" height="25" fill="#26120E" />
          <rect x="3" y="9" width="30" height="18" fill="#26120E" />
          <rect x="4" y="7" width="28" height="21" fill="#26120E" />
          {/* Cream fat rim */}
          <rect x="6" y="6" width="22" height="23" fill="#E8CFB8" />
          <rect x="4" y="10" width="28" height="16" fill="#D9BCA3" />
          {/* Deep ruby meat cut */}
          <rect x="7" y="8" width="20" height="19" fill="#9E3322" />
          <rect x="5" y="11" width="25" height="13" fill="#BA432D" />
          <rect x="8" y="9" width="17" height="14" fill="#D4573D" />
          {/* Lower right depth */}
          <rect x="20" y="17" width="10" height="8" fill="#822618" />
          <rect x="9" y="24" width="18" height="3" fill="#782114" />
          {/* Delicate Wagyu marbling veins */}
          <rect x="9" y="11" width="6" height="2" fill="#F7E4D4" />
          <rect x="14" y="12" width="4" height="2" fill="#F2D7C2" />
          <rect x="19" y="10" width="7" height="2" fill="#F7E4D4" />
          <rect x="12" y="17" width="8" height="2" fill="#F7E4D4" />
          <rect x="19" y="18" width="5" height="2" fill="#E6C7AE" />
          <rect x="8" y="20" width="5" height="2" fill="#F2D7C2" />
          {/* Bone eye */}
          <rect x="23" y="14" width="4" height="4" fill="#FFF2E6" />
          <rect x="24" y="15" width="2" height="2" fill="#D4B89E" />
        </svg>
      );

    case 'basket': {
      // High-detail woven agri-station Veg Basket (3x3, 48x48 pixel art)
      const hasStuff = fillRatio > 0;
      const lots = fillRatio > 0.35;
      return (
        <svg {...dim(size, size)} viewBox="0 0 48 48" shapeRendering="crispEdges" className={className}>
          {/* Shadow */}
          <rect x="5" y="44" width="38" height="3" fill="#110E14" opacity="0.55" />
          {/* Arched handle with metallic brackets */}
          <rect x="13" y="2" width="22" height="4" fill="#3B2614" />
          <rect x="14" y="3" width="20" height="2" fill="#C49456" />
          <rect x="16" y="3" width="12" height="1" fill="#E6BE7E" />
          <rect x="10" y="5" width="4" height="12" fill="#3B2614" />
          <rect x="11" y="6" width="2" height="10" fill="#A37640" />
          <rect x="34" y="5" width="4" height="12" fill="#3B2614" />
          <rect x="35" y="6" width="2" height="10" fill="#8C6232" />

          {/* Inside dark recess */}
          <rect x="5" y="14" width="38" height="6" fill="#21170E" />

          {/* Peeking fresh vegetables when stocked */}
          {hasStuff && (
            <>
              {/* Peeking slender greens */}
              <rect x="8" y="10" width="12" height="7" fill="#2A5E31" />
              <rect x="10" y="9" width="10" height="6" fill="#59A653" />
              <rect x="12" y="10" width="6" height="3" fill="#A9ED95" />
              {/* Peeking mushroom */}
              <rect x="22" y="11" width="9" height="6" fill="#245373" />
              <rect x="23" y="10" width="7" height="4" fill="#4998C2" />
              <rect x="25" y="11" width="2" height="2" fill="#D4F4FF" />
              {lots && (
                <>
                  {/* Extra peeking tomato & leaf */}
                  <rect x="32" y="11" width="8" height="6" fill="#C43531" />
                  <rect x="34" y="11" width="3" height="2" fill="#FF9E99" />
                  <rect x="17" y="12" width="6" height="5" fill="#72C963" />
                </>
              )}
            </>
          )}

          {/* Basket outer body */}
          <rect x="4" y="17" width="40" height="28" fill="#2B1C10" />
          <rect x="6" y="19" width="36" height="24" fill="#A67841" />
          {/* Top thick wooden rim */}
          <rect x="2" y="15" width="44" height="6" fill="#2B1C10" />
          <rect x="3" y="16" width="42" height="4" fill="#D9AE6C" />
          <rect x="4" y="16" width="40" height="1" fill="#F2D49B" />
          <rect x="3" y="19" width="42" height="1" fill="#8C6232" />

          {/* Woven slats with alternating highlights & depth */}
          {[22, 27, 32, 37].map((y, idx) => (
            <g key={y}>
              <rect x="6" y={y} width="36" height="3" fill={idx % 2 === 0 ? '#C29153' : '#B08046'} />
              <rect x="6" y={y} width="36" height="1" fill="#DEB373" opacity="0.65" />
              <rect x="6" y={y + 3} width="36" height="2" fill="#6E4B26" />
            </g>
          ))}
          {/* Vertical weave ribs */}
          {[12, 20, 28, 36].map((x) => (
            <g key={x}>
              <rect x={x} y="20" width="3" height="23" fill="#5E3E1E" />
              <rect x={x + 1} y="20" width="1" height="23" fill="#8A6032" />
            </g>
          ))}
          {/* Industrial corner metal rivets */}
          <rect x="4" y="17" width="3" height="3" fill="#64748B" />
          <rect x="41" y="17" width="3" height="3" fill="#64748B" />
          <rect x="5" y="18" width="1" height="1" fill="#CBD5E1" />
          <rect x="42" y="18" width="1" height="1" fill="#CBD5E1" />
        </svg>
      );
    }

    case 'greens_bundle': {
      // High-detail stacked bundle of 1~6 slender bok choy stalks tied with golden straw (2x2, 36x36 pixel art!)
      const layers = fillRatio <= 0 ? 0 : Math.max(1, Math.min(6, Math.ceil(fillRatio * 6)));
      return (
        <svg {...dim(size, size)} viewBox="0 0 36 36" shapeRendering="crispEdges" className={className}>
          <rect x="4" y="32" width="28" height="3" fill="#110E14" opacity="0.55" />
          {layers === 0 ? (
            <>
              {/* Empty twine loop when 0 greens remain */}
              <rect x="14" y="20" width="8" height="10" fill="#3B2B16" />
              <rect x="15" y="21" width="6" height="8" fill="#B58E47" />
              <rect x="16" y="22" width="4" height="6" fill="#231D28" />
            </>
          ) : (
            <>
              {Array.from({ length: layers }).map((_, i) => {
                const y = 26 - i * 4;
                const isTop = i === layers - 1;
                return (
                  <g key={i}>
                    {/* Dark stalk outline */}
                    <rect x="2" y={y} width="32" height="5" fill="#132417" />
                    {/* Crisp white-jade left stem */}
                    <rect x="3" y={y + 1} width="10" height="3" fill={isTop ? '#F2FAED' : '#C8DBC0'} />
                    <rect x="4" y={y + 1} width="8" height="1" fill="#FFFFFF" opacity={isTop ? 0.9 : 0.4} />
                    {/* Lush emerald right leaves */}
                    <rect x="13" y={y + 1} width="20" height="3" fill={isTop ? '#5CB854' : '#3C853E'} />
                    <rect x="16" y={y + 1} width="15" height="1" fill={isTop ? '#99E887' : '#66B85C'} />
                    <rect x="28" y={y + 2} width="5" height="2" fill="#2A612E" />
                  </g>
                );
              })}
              {/* Golden straw twine band tying the bundle together */}
              <rect
                x="13"
                y={26 - (layers - 1) * 4}
                width="5"
                height={layers * 4 + 1}
                fill="#4D3516"
              />
              <rect
                x="14"
                y={26 - (layers - 1) * 4}
                width="3"
                height={layers * 4 + 1}
                fill="#D9AE57"
              />
              <rect
                x="14"
                y={26 - (layers - 1) * 4}
                width="1"
                height={layers * 4 + 1}
                fill="#FCE288"
              />
            </>
          )}
        </svg>
      );
    }

    case 'hydro_pod': {
      // High-detail 4x3 glowing glass-and-steel Hydroponic Pod item sitting right inside Warehouse (64x48 pixel art!)
      const hasReady = fillRatio >= 1;
      return (
        <svg {...dim(size * 1.33, size)} viewBox="0 0 64 48" shapeRendering="crispEdges" className={className}>
          {/* Ground shadow */}
          <rect x="4" y="45" width="56" height="3" fill="#0E0B12" opacity="0.6" />
          {/* Heavy outer steel chassis */}
          <rect x="2" y="2" width="60" height="44" fill="#141C21" />
          <rect x="3" y="3" width="58" height="42" fill="#3B4D57" />
          <rect x="4" y="4" width="56" height="3" fill="#647D8C" />
          {/* Top full-spectrum grow-light hood */}
          <rect x="6" y="7" width="52" height="5" fill="#1E2A30" />
          <rect x="9" y="9" width="46" height="2" fill="#FCE588" />
          <rect x="14" y="10" width="36" height="1" fill="#FFFFFF" />

          {/* Dark glass terrarium interior */}
          <rect x="6" y="12" width="52" height="24" fill="#132229" />
          {/* Soft grow-light vertical sheen */}
          <rect x="9" y="12" width="16" height="22" fill="#468C9E" opacity="0.16" />
          <rect x="36" y="12" width="18" height="22" fill="#E8BF5A" opacity="0.12" />

          {/* Internal hydroponic water tray & pipes */}
          <rect x="8" y="30" width="48" height="5" fill="#1F4A61" />
          <rect x="10" y="31" width="44" height="2" fill="#5BC0DE" />
          <rect x="14" y="31" width="14" height="1" fill="#C4F1FF" />

          {/* Thriving mini pixel crops visible behind glass */}
          {/* Sprout 1: Greens */}
          <rect x="11" y="22" width="10" height="8" fill="#2E6B35" />
          <rect x="12" y="20" width="8" height="7" fill="#59B054" />
          <rect x="14" y="19" width="4" height="4" fill="#9AE887" />
          {/* Sprout 2: Bioluminescent Star-Shroom */}
          <rect x="27" y="23" width="8" height="7" fill="#255473" />
          <rect x="28" y="21" width="6" height="5" fill="#49A0CC" />
          <rect x="30" y="22" width="2" height="2" fill="#D4F4FF" />
          <rect x="30" y="26" width="2" height="4" fill="#DCE6ED" />
          {/* Sprout 3: Second Greens / Tomato */}
          <rect x="42" y="21" width="10" height="9" fill="#2E6B35" />
          <rect x="43" y="19" width="8" height="7" fill="#63BA5B" />
          <rect x="46" y="22" width="3" height="3" fill={hasReady ? '#F0564F' : '#A9F095'} />

          {/* Glass reflection diagonal streaks */}
          <rect x="10" y="14" width="2" height="14" fill="#FFFFFF" opacity="0.22" />
          <rect x="13" y="14" width="1" height="9" fill="#FFFFFF" opacity="0.14" />
          <rect x="52" y="14" width="2" height="16" fill="#FFFFFF" opacity="0.14" />

          {/* Bottom pressurized water reservoir & status LED */}
          <rect x="6" y="37" width="52" height="6" fill="#243138" />
          <rect x="9" y="39" width="26" height="3" fill="#182226" />
          <rect x="10" y="40" width="22" height="1" fill="#6DC5E8" />
          {/* Power / Harvest indicator LED */}
          <rect x="44" y="39" width="10" height="3" fill="#141C21" />
          <rect x="45" y="40" width="8" height="1" fill={hasReady ? '#82E075' : '#6DC5E8'} />
        </svg>
      );
    }

    case 'plate_stack': {
      // High-detail glazed ceramic Plate Stack (2x2, 36x36 pixel art)
      const layers = fillRatio <= 0 ? 0 : Math.max(1, Math.min(6, Math.ceil(fillRatio * 6)));
      return (
        <svg {...dim(size, size)} viewBox="0 0 36 36" shapeRendering="crispEdges" className={className}>
          <rect x="4" y="32" width="28" height="3" fill="#110E14" opacity="0.55" />
          {/* Steel dish rack base */}
          <rect x="3" y="29" width="30" height="4" fill="#232B33" />
          <rect x="4" y="30" width="28" height="2" fill="#475563" />
          {layers === 0 ? (
            <rect x="7" y="27" width="22" height="2" fill="#34404A" />
          ) : (
            Array.from({ length: layers }).map((_, i) => {
              const y = 26 - i * 4;
              const isTop = i === layers - 1;
              return (
                <g key={i}>
                  <rect x="3" y={y} width="30" height="5" fill="#182026" />
                  <rect x="2" y={y + 1} width="32" height="3" fill="#182026" />
                  <rect x="4" y={y + 1} width="28" height="3" fill={isTop ? '#F2F6FA' : '#C8D2DC'} />
                  <rect x="6" y={y + 1} width="24" height="1" fill={isTop ? '#FFFFFF' : '#E2E9F0'} />
                  <rect x="8" y={y + 3} width="20" height="1" fill="#8C9AA8" />
                  {isTop && <rect x="10" y={y + 2} width="16" height="1" fill="#CBD6E0" />}
                </g>
              );
            })
          )}
        </svg>
      );
    }

    case 'plate':
      // High-detail single glazed porcelain 2x1 plate (48x24 pixel art)
      return (
        <svg {...dim(size * 1.8, size * 0.9)} viewBox="0 0 48 24" shapeRendering="crispEdges" className={className}>
          <rect x="5" y="19" width="38" height="2" fill="#120F17" opacity="0.45" />
          <rect x="4" y="5" width="40" height="14" fill="#182028" />
          <rect x="2" y="7" width="44" height="10" fill="#182028" />
          <rect x="5" y="6" width="38" height="12" fill="#DCE4EC" />
          <rect x="3" y="8" width="42" height="8" fill="#EEF3F8" />
          <rect x="6" y="7" width="36" height="2" fill="#FFFFFF" />
          {/* Recessed inner dish well */}
          <rect x="9" y="9" width="30" height="6" fill="#B8C5D1" />
          <rect x="11" y="10" width="26" height="4" fill="#D2DCE6" />
          <rect x="12" y="10" width="12" height="1" fill="#E8EFF5" />
          {/* Subtle gold rim accent */}
          <rect x="6" y="16" width="36" height="1" fill="#9AA8B8" />
        </svg>
      );

    case 'wok': {
      // High-detail 4x2 heavy cast-iron frying pan (64x32 pixel art!)
      const isHot = wok && (wok.phase === 'oiling' || wok.phase === 'cooking');
      const isBurnt = wok?.phase === 'burnt';
      const ings = wok?.ingredients ?? [];
      const hasGreens = ings.some((i) => i.defId === 'greens');
      const hasEgg = ings.some((i) => i.defId === 'egg');
      const hasShroom = ings.some((i) => i.defId === 'shroom');
      const hasTomato = ings.some((i) => i.defId === 'tomato');
      const hasSteak = ings.some((i) => i.defId === 'steak');
      const hasSpice = ings.some((i) => i.defId === 'spice');

      return (
        <svg
          {...dim(vertical ? size : size * 2, vertical ? size * 1.55 : size)}
          viewBox="0 0 64 32"
          shapeRendering="crispEdges"
          className={className}
        >
          {/* Subtle pan shadow */}
          <rect x="6" y="29" width="34" height="2" fill="#0F0C12" opacity="0.55" />

          {/* Riveted wooden handle */}
          <rect x="41" y="12" width="22" height="8" fill="#14181F" />
          <rect x="41" y="13" width="7" height="6" fill="#64748B" />
          <rect x="42" y="14" width="5" height="2" fill="#94A3B8" />
          <rect x="48" y="13" width="14" height="6" fill="#7D5434" />
          <rect x="48" y="13" width="13" height="2" fill="#A6744C" />
          <rect x="48" y="17" width="13" height="2" fill="#593A22" />
          {/* Hang hole */}
          <rect x="58" y="15" width="2" height="2" fill="#1E1824" />

          {/* Heavy cast-iron skillet body */}
          <rect x="6" y="2" width="34" height="28" fill="#10141A" />
          <rect x="3" y="5" width="40" height="22" fill="#10141A" />
          <rect x="2" y="8" width="42" height="16" fill="#10141A" />
          {/* Brushed steel rim */}
          <rect x="7" y="3" width="32" height="26" fill="#526273" />
          <rect x="4" y="6" width="38" height="20" fill="#5D6F82" />
          <rect x="3" y="9" width="40" height="14" fill="#6A7E94" />
          <rect x="8" y="4" width="28" height="2" fill="#8FA4BA" />
          {/* Cast-iron cooking bed */}
          <rect x="8" y="6" width="30" height="20" fill={isBurnt ? '#141114' : '#232A33'} />
          <rect x="6" y="8" width="34" height="16" fill={isBurnt ? '#141114' : '#29313B'} />
          <rect x="10" y="9" width="26" height="14" fill={isBurnt ? '#191519' : '#20262E'} />

          {/* Shimmering golden rapeseed oil pool */}
          {isHot && !isBurnt && (
            <>
              <rect x="9" y="8" width="28" height="16" fill="#B88324" opacity="0.62" />
              <rect x="11" y="10" width="24" height="12" fill="#D49E35" opacity="0.55" />
              <rect x="12" y="10" width="7" height="2" fill="#FCE588" />
              <rect x="25" y="18" width="6" height="2" fill="#FCE588" />
              <rect x="29" y="12" width="3" height="2" fill="#FFF2BA" />
            </>
          )}

          {/* Detailed sizzling ingredients inside pan */}
          {!isBurnt && hasGreens && (
            <>
              <rect x="10" y="9" width="9" height="5" fill="#3B7D40" />
              <rect x="12" y="10" width="6" height="3" fill="#77CC68" />
              <rect x="13" y="11" width="3" height="1" fill="#C9F7B0" />
              <rect x="22" y="16" width="11" height="5" fill="#2E6B35" />
              <rect x="24" y="17" width="8" height="3" fill="#5CB354" />
              <rect x="16" y="14" width="7" height="4" fill="#82D46E" />
            </>
          )}
          {!isBurnt && hasShroom && (
            <>
              <rect x="20" y="9" width="7" height="5" fill="#3B82A8" />
              <rect x="22" y="10" width="4" height="2" fill="#B2E8FA" />
              <rect x="12" y="17" width="7" height="5" fill="#B8744B" />
              <rect x="14" y="18" width="4" height="2" fill="#F2D0AE" />
              <rect x="28" y="12" width="6" height="5" fill="#4998C2" />
            </>
          )}
          {!isBurnt && hasTomato && (
            <>
              <rect x="11" y="14" width="6" height="6" fill="#C43531" />
              <rect x="12" y="15" width="3" height="2" fill="#FF9E99" />
              <rect x="26" y="10" width="6" height="6" fill="#E04E4A" />
              <rect x="28" y="11" width="2" height="2" fill="#FFC2BF" />
            </>
          )}
          {!isBurnt && hasEgg && (
            <>
              <rect x="14" y="11" width="10" height="7" fill="#FFF4D6" />
              <rect x="16" y="12" width="6" height="5" fill="#F2B93B" />
              <rect x="17" y="13" width="3" height="2" fill="#FFE680" />
              <rect x="24" y="15" width="8" height="6" fill="#FCE9B8" />
              <rect x="26" y="16" width="4" height="4" fill="#E8A62E" />
            </>
          )}
          {!isBurnt && hasSpice && (
            <>
              <rect x="15" y="12" width="2" height="2" fill="#D5A6FF" />
              <rect x="23" y="14" width="2" height="2" fill="#FCE288" />
              <rect x="29" y="16" width="2" height="2" fill="#C48EF2" />
            </>
          )}
          {!isBurnt && hasSteak && (
            <>
              <rect x="11" y="9" width="24" height="14" fill="#6E2414" />
              <rect x="13" y="10" width="20" height="12" fill="#A83E25" />
              <rect x="15" y="11" width="16" height="9" fill="#C45335" />
              {/* Sear grill marks */}
              <rect x="16" y="10" width="2" height="11" fill="#3D140B" />
              <rect x="22" y="10" width="2" height="11" fill="#3D140B" />
              <rect x="28" y="10" width="2" height="11" fill="#3D140B" />
            </>
          )}

          {/* Burnt smoke & charcoal */}
          {isBurnt && (
            <>
              <rect x="11" y="10" width="24" height="12" fill="#0D0B0E" />
              <rect x="14" y="3" width="4" height="6" fill="#64748B" opacity="0.85" />
              <rect x="24" y="1" width="5" height="7" fill="#475569" opacity="0.85" />
              <rect x="20" y="5" width="3" height="4" fill="#94A3B8" opacity="0.7" />
            </>
          )}

          {/* Induction ring glow */}
          {isHot && !isBurnt && (
            <>
              <rect x="10" y="29" width="26" height="2" fill="#E86A33" />
              <rect x="15" y="29" width="16" height="1" fill="#FCE588" />
            </>
          )}
        </svg>
      );
    }

    case 'oil': {
      // High-detail tall glass Rapeseed Oil bottle (1x3, 18x54 pixel art)
      const liquidH = Math.max(1, Math.round(32 * Math.max(0, Math.min(1, fillRatio))));
      const liquidY = 50 - liquidH;
      return (
        <svg {...dim(size * 0.45, size * 1.35)} viewBox="0 0 18 54" shapeRendering="crispEdges" className={className}>
          {/* Metal pour nozzle & cap */}
          <rect x="7" y="1" width="4" height="4" fill="#182026" />
          <rect x="8" y="2" width="2" height="3" fill="#E8BF5A" />
          <rect x="5" y="5" width="8" height="4" fill="#182026" />
          <rect x="6" y="6" width="6" height="2" fill="#94A3B8" />
          <rect x="7" y="6" width="2" height="2" fill="#E2E8F0" />
          {/* Bottle neck */}
          <rect x="5" y="9" width="8" height="5" fill="#182026" />
          <rect x="6" y="9" width="6" height="5" fill="#3B4957" />
          <rect x="7" y="10" width="2" height="4" fill="#64788C" />
          {/* Bottle shoulders & tall clear glass body */}
          <rect x="3" y="14" width="12" height="3" fill="#182026" />
          <rect x="2" y="16" width="14" height="36" fill="#182026" />
          <rect x="4" y="15" width="10" height="3" fill="#2F3B47" />
          <rect x="3" y="17" width="12" height="34" fill="#26313B" />
          {/* Dynamic amber-gold rapeseed oil */}
          {fillRatio > 0 && (
            <>
              <rect x="3" y={liquidY} width="12" height={liquidH} fill="#CF9625" />
              <rect x="4" y={liquidY} width="3" height={liquidH} fill="#F2CC5C" />
              <rect x="5" y={liquidY} width="1" height={liquidH} fill="#FFF2B2" />
              <rect x="12" y={liquidY} width="3" height={liquidH} fill="#9C6B14" />
              {/* Top oil meniscus shimmer */}
              <rect x="3" y={liquidY} width="12" height="2" fill="#FCE288" />
            </>
          )}
          {/* Glass specular streak & ml measurement ticks */}
          <rect x="4" y="18" width="1" height="30" fill="#FFFFFF" opacity="0.32" />
          {[22, 28, 34, 40, 46].map((y) => (
            <rect key={y} x="12" y={y} width="2" height="1" fill="#CBD5E1" opacity="0.7" />
          ))}
        </svg>
      );
    }

    case 'spice': {
      // High-detail Star-Pepper Grinder Jar (1x2, 20x40 pixel art)
      const fillH = Math.max(1, Math.round(22 * Math.max(0, Math.min(1, fillRatio))));
      const fillY = 36 - fillH;
      return (
        <svg {...dim(size * 0.5, size)} viewBox="0 0 20 40" shapeRendering="crispEdges" className={className}>
          {/* Stainless steel grinder cap */}
          <rect x="4" y="2" width="12" height="8" fill="#181D24" />
          <rect x="5" y="3" width="10" height="6" fill="#8C9CAD" />
          <rect x="6" y="4" width="3" height="4" fill="#DCE5EE" />
          <rect x="12" y="4" width="2" height="4" fill="#5D6D7E" />
          {/* Dark amethyst glass jar */}
          <rect x="2" y="10" width="16" height="28" fill="#1D1229" />
          <rect x="3" y="11" width="14" height="26" fill="#312045" />
          {fillRatio > 0 && (
            <>
              <rect x="3" y={fillY} width="14" height={fillH} fill="#7B4BA3" />
              <rect x="4" y={fillY} width="4" height={fillH} fill="#A974D4" />
              {/* Golden star-pepper flecks */}
              <rect x="6" y={fillY + 2} width="2" height="2" fill="#F2CC5C" />
              <rect x="11" y={fillY + 5} width="2" height="2" fill="#F2CC5C" />
              {fillH > 10 && <rect x="8" y={fillY + 9} width="2" height="2" fill="#FCE588" />}
            </>
          )}
          <rect x="4" y="13" width="1" height="22" fill="#FFFFFF" opacity="0.28" />
        </svg>
      );
    }

    case 'dish_greens':
    case 'dish_egg_greens':
    case 'dish_shroom':
    case 'dish_pepper_shroom':
    case 'dish_shroom_greens':
    case 'dish_tomato_shroom':
    case 'dish_steak': {
      // High-detail plated dishes (3x2, 48x32 pixel art!)
      const isSteak = defId === 'dish_steak';
      const isTomato = defId === 'dish_tomato_shroom';
      const isEgg = defId === 'dish_egg_greens';
      const isPepperShroom = defId === 'dish_pepper_shroom';
      const isShroom =
        defId === 'dish_shroom' || defId === 'dish_shroom_greens' || isTomato || isPepperShroom;
      const isGreens = defId === 'dish_greens' || defId === 'dish_shroom_greens' || isEgg;
      return (
        <svg {...dim(size * 1.5, size)} viewBox="0 0 48 32" shapeRendering="crispEdges" className={className}>
          {/* Rising pixel steam */}
          <rect x="15" y="2" width="2" height="4" fill="#E2E8F0" opacity="0.7" />
          <rect x="16" y="1" width="2" height="2" fill="#FFFFFF" opacity="0.5" />
          <rect x="29" y="1" width="2" height="5" fill="#E2E8F0" opacity="0.7" />
          <rect x="30" y="0" width="2" height="2" fill="#FFFFFF" opacity="0.5" />
          {/* Plate shadow */}
          <rect x="5" y="28" width="38" height="3" fill="#110E14" opacity="0.55" />
          {/* Glazed white porcelain oval plate */}
          <rect x="3" y="14" width="42" height="15" fill="#182028" />
          <rect x="1" y="16" width="46" height="11" fill="#182028" />
          <rect x="4" y="15" width="40" height="13" fill="#D5DFE8" />
          <rect x="2" y="17" width="44" height="9" fill="#EDF3F8" />
          <rect x="6" y="16" width="36" height="2" fill="#FFFFFF" />
          <rect x="7" y="18" width="34" height="7" fill="#B8C5D4" />

          {/* Dish contents */}
          {isTomato && (
            <>
              <rect x="9" y="15" width="30" height="8" fill="#B82E2A" />
              <rect x="12" y="13" width="24" height="8" fill="#DE4540" />
              <rect x="15" y="14" width="5" height="3" fill="#FF9E99" />
              <rect x="28" y="15" width="5" height="3" fill="#FF8C87" />
            </>
          )}
          {isGreens && (
            <>
              <rect x="9" y="15" width="30" height="8" fill="#2E6B35" />
              <rect x="11" y="12" width="26" height="9" fill="#4E9E4C" />
              <rect x="14" y="11" width="18" height="7" fill="#77CC68" />
              <rect x="16" y="13" width="8" height="2" fill="#C9F7B0" />
              <rect x="27" y="15" width="7" height="2" fill="#B0ED95" />
            </>
          )}
          {isEgg && (
            <>
              <rect x="12" y="11" width="10" height="6" fill="#F2B93B" />
              <rect x="14" y="12" width="6" height="3" fill="#FFE88A" />
              <rect x="24" y="13" width="11" height="6" fill="#E8A62E" />
              <rect x="26" y="14" width="6" height="3" fill="#FFF0A8" />
              <rect x="19" y="16" width="7" height="4" fill="#F7C954" />
            </>
          )}
          {isShroom && (
            <>
              <rect x="13" y="11" width="8" height="5" fill="#357399" />
              <rect x="15" y="11" width="4" height="2" fill="#B2E8FA" />
              <rect x="24" y="10" width="9" height="5" fill="#B56E45" />
              <rect x="26" y="11" width="4" height="2" fill="#F7D5B5" />
              <rect x="19" y="15" width="8" height="5" fill="#4998C2" />
              <rect x="21" y="16" width="3" height="2" fill="#D4F4FF" />
            </>
          )}
          {isPepperShroom && (
            <>
              <rect x="11" y="14" width="26" height="6" fill="#593575" opacity="0.55" />
              <rect x="14" y="12" width="2" height="2" fill="#FCE288" />
              <rect x="22" y="11" width="2" height="2" fill="#E3BAFF" />
              <rect x="30" y="14" width="2" height="2" fill="#FCE288" />
              <rect x="18" y="17" width="2" height="2" fill="#E3BAFF" />
            </>
          )}
          {isSteak && (
            <>
              <rect x="9" y="12" width="30" height="11" fill="#541B0E" />
              <rect x="11" y="11" width="26" height="10" fill="#9E3A22" />
              <rect x="13" y="12" width="22" height="8" fill="#BD4D31" />
              {/* Grill marks & golden pepper garnish */}
              <rect x="16" y="11" width="2" height="9" fill="#3D1208" />
              <rect x="23" y="11" width="2" height="9" fill="#3D1208" />
              <rect x="30" y="11" width="2" height="9" fill="#3D1208" />
              <rect x="19" y="14" width="2" height="2" fill="#FCE288" />
              <rect x="27" y="15" width="2" height="2" fill="#FCE288" />
              <rect x="13" y="16" width="4" height="3" fill="#59A653" />
            </>
          )}
          {/* Golden oil sheen sparkle */}
          <rect x="21" y="12" width="2" height="1" fill="#FFF7CC" />
        </svg>
      );
    }
    default:
      return null;
  }
};

// High-Detail Deep Space Pawnshop style Pixel Character Portraits (44x40!)
export const CustomerAvatar: React.FC<{
  avatarId: 'scout' | 'botanist' | 'courier' | 'inspector' | 'engineer';
  urgent?: boolean;
}> = ({ avatarId, urgent }) => {
  const styles: Record<
    string,
    {
      hat: string;
      hatHi: string;
      hatSh: string;
      skin: string;
      skinHi: string;
      skinSh: string;
      coat: string;
      coatHi: string;
      shirt: string;
      accent: string;
      hair: string;
    }
  > = {
    scout: {
      hat: '#2F6160',
      hatHi: '#4E8C8A',
      hatSh: '#1E4040',
      skin: '#C99C76',
      skinHi: '#E0B794',
      skinSh: '#946C4D',
      coat: '#2E5B5C',
      coatHi: '#488284',
      shirt: '#99C2BD',
      accent: '#E5BD5C',
      hair: '#24292E',
    },
    courier: {
      hat: '#AD8846',
      hatHi: '#D9B368',
      hatSh: '#735729',
      skin: '#D4A882',
      skinHi: '#EBC4A0',
      skinSh: '#9C7351',
      coat: '#825F32',
      coatHi: '#AD8247',
      shirt: '#3E3328',
      accent: '#F0CA6C',
      hair: '#36271C',
    },
    engineer: {
      hat: '#6D6862',
      hatHi: '#969089',
      hatSh: '#47433E',
      skin: '#BA8C68',
      skinHi: '#D4A783',
      skinSh: '#825C40',
      coat: '#A69372',
      coatHi: '#C7B491',
      shirt: '#474039',
      accent: '#DE8540',
      hair: '#292522',
    },
    botanist: {
      hat: '#326344',
      hatHi: '#599E6E',
      hatSh: '#1F402B',
      skin: '#DBB593',
      skinHi: '#F0CEB0',
      skinSh: '#A37E60',
      coat: '#284F37',
      coatHi: '#417A57',
      shirt: '#A7DBA8',
      accent: '#E8C566',
      hair: '#453224',
    },
    inspector: {
      hat: '#2B3A4D',
      hatHi: '#4D6787',
      hatSh: '#1A2430',
      skin: '#CCA27E',
      skinHi: '#E3BC9A',
      skinSh: '#916B4C',
      coat: '#243242',
      coatHi: '#3C526B',
      shirt: '#8BB4D6',
      accent: '#E5B94C',
      hair: '#3D4652',
    },
  };
  const s = styles[avatarId] ?? styles.scout;

  return (
    <svg width="132" height="120" viewBox="0 0 44 40" shapeRendering="crispEdges" className="pixel-customer-svg">
      {/* Coat & broad shoulders */}
      <rect x="6" y="29" width="32" height="11" fill="#12171A" />
      <rect x="4" y="32" width="36" height="8" fill="#12171A" />
      <rect x="7" y="30" width="30" height="10" fill={s.coat} />
      <rect x="5" y="33" width="34" height="7" fill={s.coat} />
      {/* Shoulder lighting */}
      <rect x="8" y="30" width="9" height="2" fill={s.coatHi} />
      <rect x="27" y="30" width="9" height="2" fill={s.coatHi} />
      {/* Inner shirt & collar V */}
      <rect x="15" y="30" width="14" height="10" fill={s.shirt} />
      <rect x="19" y="32" width="6" height="8" fill={s.coat} />
      <rect x="14" y="30" width="3" height="6" fill={s.coatHi} />
      <rect x="27" y="30" width="3" height="6" fill={s.coatHi} />
      {/* Tactical straps & badge */}
      <rect x="10" y="31" width="3" height="9" fill={s.accent} opacity="0.9" />
      <rect x="31" y="31" width="3" height="9" fill={s.accent} opacity="0.9" />
      <rect x="10" y="35" width="3" height="2" fill="#1C2226" />
      <rect x="31" y="35" width="3" height="2" fill="#1C2226" />

      {/* Neck with cast shadow */}
      <rect x="18" y="25" width="8" height="6" fill="#15191C" />
      <rect x="19" y="25" width="6" height="5" fill={s.skinSh} />
      <rect x="20" y="26" width="4" height="4" fill={s.skin} />

      {/* Head silhouette */}
      <rect x="14" y="12" width="16" height="14" fill="#15191C" />
      <rect x="13" y="15" width="18" height="9" fill="#15191C" />
      {/* Face shading */}
      <rect x="15" y="13" width="14" height="12" fill={s.skin} />
      <rect x="15" y="13" width="8" height="7" fill={s.skinHi} />
      <rect x="15" y="22" width="14" height="3" fill={s.skinSh} />
      <rect x="26" y="14" width="3" height="10" fill={s.skinSh} />
      {/* Hair sideburns */}
      <rect x="14" y="13" width="2" height="5" fill={s.hair} />
      <rect x="28" y="13" width="2" height="5" fill={s.hair} />
      {/* Brow shadow under hat */}
      <rect x="15" y="14" width="14" height="2" fill={s.skinSh} opacity="0.65" />

      {/* Expressive eyes with pixel catchlights */}
      <rect x="17" y="17" width="3" height="3" fill="#14181C" />
      <rect x="17" y="17" width="1" height="1" fill="#F0F4F8" />
      <rect x="24" y="17" width="3" height="3" fill="#14181C" />
      <rect x="24" y="17" width="1" height="1" fill="#F0F4F8" />
      {/* Nose & mouth */}
      <rect x="21" y="19" width="2" height="2" fill={s.skinSh} />
      <rect x="19" y="22" width="6" height="1" fill={urgent ? '#E04E4A' : '#633F2A'} />
      {urgent && <rect x="20" y="23" width="4" height="1" fill="#8C2320" />}

      {/* Comm earpiece */}
      <rect x="30" y="17" width="3" height="4" fill="#232B33" />
      <rect x="31" y="18" width="1" height="2" fill={s.accent} />

      {/* Detailed layered hat / cap */}
      <rect x="10" y="10" width="24" height="4" fill="#12161A" />
      <rect x="13" y="5" width="18" height="6" fill="#12161A" />
      <rect x="14" y="6" width="16" height="5" fill={s.hat} />
      <rect x="15" y="6" width="10" height="2" fill={s.hatHi} />
      <rect x="14" y="9" width="16" height="2" fill={s.hatSh} />
      {/* Hat brim */}
      <rect x="11" y="11" width="22" height="2" fill={s.hatHi} />
      <rect x="11" y="12" width="22" height="1" fill={s.hat} />
      {/* Cap band / visor accent */}
      <rect x="14" y="9" width="16" height="1" fill={s.accent} />
      {avatarId === 'courier' && <rect x="28" y="11" width="6" height="2" fill={s.hatHi} />}
      {avatarId === 'inspector' && <rect x="20" y="7" width="4" height="2" fill={s.accent} />}

      {/* Urgent pixel alert */}
      {urgent && (
        <>
          <rect x="35" y="4" width="4" height="10" fill="#14181C" />
          <rect x="36" y="5" width="2" height="5" fill="#EF4444" />
          <rect x="36" y="11" width="2" height="2" fill="#EF4444" />
        </>
      )}
    </svg>
  );
};

export const HydroIcon: React.FC<{ moduleId: string; size?: number }> = ({ moduleId, size = 32 }) => {
  if (moduleId === 'crop_greens') return <ItemSprite defId="greens" size={size * 0.72} />;
  if (moduleId === 'crop_shroom') return <ItemSprite defId="shroom" size={size} />;
  if (moduleId === 'crop_tomato') return <ItemSprite defId="tomato" size={size} />;
  if (moduleId === 'crop_steak') return <ItemSprite defId="steak" size={size * 0.9} />;

  if (moduleId === 'dev_purifier') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" shapeRendering="crispEdges">
        <rect x="4" y="2" width="16" height="20" fill="#11232E" />
        <rect x="5" y="3" width="14" height="18" fill="#2A6582" />
        <rect x="6" y="4" width="4" height="16" fill="#468CAE" />
        <rect x="8" y="6" width="8" height="10" fill="#6DC5E8" />
        <rect x="11" y="8" width="2" height="6" fill="#E3F7FF" />
        <rect x="7" y="18" width="10" height="2" fill="#A5E3FA" />
      </svg>
    );
  }
  if (moduleId === 'dev_pipe') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" shapeRendering="crispEdges">
        <rect x="8" y="1" width="8" height="22" fill="#1A3B4A" />
        <rect x="1" y="8" width="22" height="8" fill="#1A3B4A" />
        <rect x="9" y="2" width="6" height="20" fill="#4B9EB8" />
        <rect x="2" y="9" width="20" height="6" fill="#4B9EB8" />
        <rect x="10" y="2" width="2" height="20" fill="#8CD7ED" />
        <rect x="2" y="10" width="20" height="2" fill="#8CD7ED" />
        <rect x="8" y="8" width="8" height="8" fill="#BCEEFF" />
      </svg>
    );
  }
  if (moduleId === 'dev_lamp') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" shapeRendering="crispEdges">
        <rect x="2" y="5" width="20" height="6" fill="#473310" />
        <rect x="3" y="6" width="18" height="4" fill="#F2CC6B" />
        <rect x="5" y="7" width="14" height="2" fill="#FFF4C2" />
        <rect x="5" y="13" width="2" height="7" fill="#E5B94C" />
        <rect x="11" y="13" width="2" height="8" fill="#FCE588" />
        <rect x="17" y="13" width="2" height="7" fill="#E5B94C" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" shapeRendering="crispEdges">
      <rect x="3" y="4" width="18" height="16" fill="#2A1540" />
      <rect x="4" y="5" width="16" height="14" fill="#7848A3" />
      <rect x="5" y="6" width="5" height="12" fill="#9D68CC" />
      <rect x="11" y="8" width="2" height="8" fill="#F2E2FF" />
      <rect x="8" y="11" width="8" height="2" fill="#F2E2FF" />
    </svg>
  );
};
