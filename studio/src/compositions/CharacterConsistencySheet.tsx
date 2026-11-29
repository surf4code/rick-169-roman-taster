import React from "react";
import { AbsoluteFill } from "remotion";
import charactersData from "../data/characters.json";
import { CharacterId, CharacterSvg } from "../components/CharacterSvg";
import { BabySvg } from "../components/props/Baby";
import { EmotionName } from "../utils/emotions";

const FIRST30_IDS = ["mother", "father", "emperor", "scribe", "servant_a", "servant_b", "palace_guard", "taster_protagonist"];
const MIKO_EXPRESSIONS: { exp: EmotionName; label: string; turn: number }[] = [
  { exp: "neutral", label: "neutral", turn: 0 },
  { exp: "happy_relief", label: "happy", turn: 0.3 },
  { exp: "sad_slump", label: "sad / lid", turn: -0.3 },
  { exp: "shocked", label: "shocked", turn: 0.25 },
];
const RICK_EXPRESSIONS: EmotionName[] = ["neutral", "happy_relief", "shocked", "skeptical", "sad_slump", "nervous_sweat"];

/** Live consistency sheet: every character, same rig, neutral + 3 emotions, rendered from characters.json. */
export const CharacterConsistencySheet: React.FC<{ ids?: string[]; look?: "rick" | "miko" }> = ({ ids, look = "miko" }) => {
  const miko = look === "miko";
  const targetIds = ids && ids.length ? ids : (miko ? FIRST30_IDS : undefined);
  const entries = targetIds
    ? targetIds.filter((id) => (charactersData.cast as Record<string, any>)[id]).map((id) => [id, (charactersData.cast as Record<string, any>)[id]] as [string, any])
    : Object.entries(charactersData.cast).filter(([, spec]: [string, any]) => !spec.isHost);

  if (ids && ids.length) {
    return (
      <AbsoluteFill style={{ backgroundColor: miko ? "#2D2436" : "#F8F2E4", padding: 20, flexDirection: "row", flexWrap: "wrap", gap: 12, alignContent: "flex-start" }}>
        {entries.map(([id, spec]: [string, any]) => (
          <div key={id} style={{ width: 300, textAlign: "center", fontFamily: "sans-serif", fontWeight: 900, color: miko ? "#F4F0E8" : "#141414" }}>
            <CharacterSvg characterId={id as CharacterId} emotion="neutral" width={290} height={414} uid={`${id}-big`} look={look} />
            <div>{spec.displayName}</div>
          </div>
        ))}
      </AbsoluteFill>
    );
  }

  if (miko) {
    return (
      <AbsoluteFill style={{ backgroundColor: "#1E1726", padding: 18, fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 22, fontWeight: 900, color: "#FFF6E0", backgroundColor: "#141020", border: "2px solid #F6B84E", padding: "8px 20px", borderRadius: 10, marginBottom: 12 }}>
          <span>MIKO CHARACTER CONSISTENCY SHEET · FIRST 30s CAST ({entries.length} + BABY)</span>
          <span style={{ fontSize: 14, fontWeight: 700, color: "#F6B84E" }}>Bible 1–2: 1.1%/3.3% head ring · gold lit rim · 2% clothes · shifted face block</span>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12, flex: 1 }}>
          {entries.map(([id, spec]: [string, any]) => (
            <div key={id} style={{ backgroundColor: "#2D2436", border: "2px solid #4A3D58", borderRadius: 12, padding: "8px 12px", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
              <div style={{ display: "flex", gap: 8, alignItems: "center", justifyContent: "space-between" }}>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <div style={{ backgroundColor: spec.roleTagColor, color: "#FFF", borderRadius: 6, padding: "3px 10px", fontWeight: 900, fontSize: 15 }}>{spec.displayName}</div>
                  <div style={{ fontSize: 12, color: "#CBD5E1" }}>{spec.outfit} · {spec.hairStyle} · h{spec.heightScale}</div>
                </div>
                <div style={{ display: "flex", gap: 4 }}>
                  <span style={{ width: 14, height: 14, borderRadius: 4, backgroundColor: spec.bodyColor, border: "1px solid #FFF" }} />
                  <span style={{ width: 14, height: 14, borderRadius: 4, backgroundColor: spec.accentColor, border: "1px solid #FFF" }} />
                </div>
              </div>
              <div style={{ display: "flex", justifyContent: "space-around", alignItems: "flex-end", height: 242 }}>
                {MIKO_EXPRESSIONS.map(({ exp, label, turn }) => (
                  <div key={exp} style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                    <div style={{ transform: `scale(${Math.min(1.04, spec.heightScale ?? 1)})`, transformOrigin: "50% 100%" }}>
                      <CharacterSvg
                        characterId={id as CharacterId}
                        emotion={exp}
                        turn={turn}
                        collar={id === "mother" && exp === "sad_slump"}
                        look="miko"
                        width={136}
                        height={194}
                        uid={`${id}-${exp}-miko`}
                      />
                    </div>
                    <div style={{ fontSize: 11, fontWeight: 700, color: "#E2D9EC", marginTop: 2 }}>{id === "mother" && exp === "sad_slump" ? "sad + collar" : label}</div>
                  </div>
                ))}
              </div>
            </div>
          ))}
          <div style={{ backgroundColor: "#2D2436", border: "2px solid #4A3D58", borderRadius: 12, padding: "8px 12px", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
            <div style={{ display: "flex", gap: 8, alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <div style={{ backgroundColor: "#F2A53A", color: "#141414", borderRadius: 6, padding: "3px 10px", fontWeight: 900, fontSize: 15 }}>BABY (VERNA)</div>
                <div style={{ fontSize: 12, color: "#CBD5E1" }}>swaddle · curl tuft · S01/S06/S07/S11</div>
              </div>
            </div>
            <div style={{ display: "flex", justifyContent: "space-around", alignItems: "center", height: 242 }}>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                <BabySvg blink={false} width={260} height={230} />
                <div style={{ fontSize: 11, fontWeight: 700, color: "#E2D9EC" }}>awake</div>
              </div>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                <BabySvg blink={true} width={260} height={230} />
                <div style={{ fontSize: 11, fontWeight: 700, color: "#E2D9EC" }}>blink / resting</div>
              </div>
            </div>
          </div>
        </div>
      </AbsoluteFill>
    );
  }

  return (
    <AbsoluteFill style={{ backgroundColor: "#F8F2E4", padding: 20, fontFamily: "sans-serif" }}>
      <div style={{ fontSize: 24, fontWeight: 900, color: "#FFF6E0", backgroundColor: "#181E2C", padding: "10px 20px", borderRadius: 10, marginBottom: 12 }}>
        RICK-169 CHARACTER CONSISTENCY SHEET (LIVE RIG: CharacterSvg + src/data/characters.json) - {entries.length} characters
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10 }}>
        {entries.map(([id, spec]: [string, any]) => (
          <div key={id} style={{ backgroundColor: "#FFFBF0", border: "3px solid #141414", borderRadius: 14, padding: "8px 10px" }}>
            <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 2 }}>
              <div style={{ backgroundColor: spec.roleTagColor, color: "#FFF", borderRadius: 8, border: "2px solid #141414", padding: "4px 10px", fontWeight: 900, fontSize: 16 }}>{spec.displayName}</div>
              <div style={{ fontSize: 12, color: "#475569" }}>{spec.roleLabel} · {spec.outfit} · {spec.hairStyle} · h{spec.heightScale}</div>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", height: 125 }}>
              {RICK_EXPRESSIONS.map((exp) => (
                <div key={exp} style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                  <div style={{ transform: `scale(${spec.heightScale ?? 1})`, transformOrigin: "50% 100%" }}>
                    <CharacterSvg characterId={id as CharacterId} emotion={exp} look={look} width={80} height={114} uid={`${id}-${exp}`} />
                  </div>
                  <div style={{ fontSize: 11, fontWeight: 800, color: "#242A38", marginTop: -4 }}>{exp.replace("_", " ")}</div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};
