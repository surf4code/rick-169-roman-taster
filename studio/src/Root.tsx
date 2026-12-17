import { Test10, TEST10_FRAMES } from "./gta/test10";
import { NpcThumb } from "./bern/Thumb";
import { NpcFilm, FILM_FRAMES } from "./bern/Film";
import { Preview as BernPreview, PREVIEW_FRAMES } from "./bern/Preview";
import { TestBern, BernPoses, BERN_TEST_FRAMES } from "./bern/TestBern";
import { Test25, TEST25_FRAMES } from "./gta/test25";
import { GtaSheet } from "./gta/sheet";
import { GtaFilm, GTA_FRAMES } from "./gta/film";
import { Test20, TEST20_FRAMES } from "./original/test20";
import { BC3D } from "./bodycount/living3d";
import React from "react";
import { Composition } from "remotion";
import { StyleTestOpening } from "./compositions/StyleTestOpening";
import shotPlan from "./data/styleTestShots.json";
import timedPlan from "./data/shots_timed.json";
import first20 from "./data/first20.json";
import first20Miko from "./data/first20_miko.json";
import first20Miko2 from "./data/first20_miko2.json";
import first30Miko from "./data/first30_miko.json";
import { Match10 } from "./flat/Match10";
import { Flat30 } from "./flat/Flat30";
import { Preview30 } from "./flat/Preview30";
import { Toon3DTest } from "./toon3d/Toon3DTest";
import { T03 } from "./mikolab/T03";
import { T06 } from "./mikolab/T06";
import { T12 } from "./mikolab/T12";
import { T05 } from "./mikolab/T05";
import { T11 } from "./mikolab/T11";
import { T08 } from "./mikolab/T08";
import { T10 } from "./mikolab/T10";
import { T01 } from "./mikolab/T01";
import { T02 } from "./mikolab/T02";
import { ExpressionSheet } from "./mikolab/ExpressionSheet";
import { Mistress30 } from "./mikolab/Mistress30";
import { TudorCast } from "./mikolab/TudorCast";
import { FaceGrid } from "./mikolab/FaceGrid";
import { CtaEnd } from "./mikolab/CtaEnd";
import { KingsMistress, kmMetadata } from "./mikolab/KingsMistress";
import { Zero60 } from "./mikolab/Zero";
import { ZeroArc, zeroArcHas } from "./mikolab/ZeroArcs";
import { ZERO_ARCS } from "./mikolab/zero_arcs_meta";
import { TudorCastAdults } from "./mikolab/TudorCastAdults";
import { Preview30Miko } from "./mikolab/Preview30Miko";
import { SetTest } from "./compositions/SetTest";
import { CharacterConsistencySheet } from "./compositions/CharacterConsistencySheet";
import { BodyCount } from "./bodycount/BodyCount";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="StyleTestOpening"
      component={StyleTestOpening}
      durationInFrames={shotPlan.meta.total_frames}
      fps={30}
      width={1920}
      height={1080}
    />
    {/* TODO: Placeholder composition (currently points to StyleTestOpening stretched to 37,800 frames).
        Replace with full 21-minute MainVideo composition after Phase 2 script and Phase 3 timeline approval. */}
    <Composition
      id="MainVideo"
      component={StyleTestOpening}
      durationInFrames={37800}
      fps={30}
      width={1920}
      height={1080}
    />
    <Composition
      id="First20"
      component={StyleTestOpening as any}
      durationInFrames={600}
      fps={30}
      width={1920}
      height={1080}
      defaultProps={{ plan: first20 }}
    />
    <Composition
      id="First20Miko"
      component={StyleTestOpening as any}
      durationInFrames={600}
      fps={30}
      width={1920}
      height={1080}
      defaultProps={{ plan: first20Miko }}
    />
    <Composition
      id="First20MikoV2"
      component={StyleTestOpening as any}
      durationInFrames={600}
      fps={30}
      width={1920}
      height={1080}
      defaultProps={{ plan: first20Miko2 }}
    />
    <Composition
      id="First20MikoV2-60fps"
      component={StyleTestOpening as any}
      durationInFrames={1200}
      fps={60}
      width={1920}
      height={1080}
      defaultProps={{ plan: first20Miko2 }}
    />
    <Composition
      id="First30Miko"
      component={StyleTestOpening as any}
      durationInFrames={900}
      fps={30}
      width={1920}
      height={1080}
      defaultProps={{ plan: first30Miko }}
    />
    <Composition
      id="First30Miko-60fps"
      component={StyleTestOpening as any}
      durationInFrames={1800}
      fps={60}
      width={1920}
      height={1080}
      defaultProps={{ plan: first30Miko }}
    />
    {/* MikoLab: frame recreations at the reference size */}
    <Composition id="Preview30Miko" component={Preview30Miko as any} durationInFrames={900} fps={30} width={1920} height={1080} />
    <Composition id="Preview30Miko-60fps" component={Preview30Miko as any} durationInFrames={1800} fps={60} width={1920} height={1080} />
    <Composition id="TudorCastAdults" component={TudorCastAdults} durationInFrames={1} fps={30} width={1400} height={720} />
    <Composition id="KM-Act1" component={KingsMistress} durationInFrames={600} fps={60} width={1920} height={1080} defaultProps={{ fromLine: 0, toLine: 41 }} calculateMetadata={kmMetadata} />
    <Composition id="KM-Act2" component={KingsMistress} durationInFrames={600} fps={60} width={1920} height={1080} defaultProps={{ fromLine: 41, toLine: 76 }} calculateMetadata={kmMetadata} />
    <Composition id="KM-Act3" component={KingsMistress} durationInFrames={600} fps={60} width={1920} height={1080} defaultProps={{ fromLine: 76, toLine: 121 }} calculateMetadata={kmMetadata} />
    <Composition id="KM-Act4" component={KingsMistress} durationInFrames={600} fps={60} width={1920} height={1080} defaultProps={{ fromLine: 121, toLine: 156 }} calculateMetadata={kmMetadata} />
    <Composition id="KM-Act5" component={KingsMistress} durationInFrames={600} fps={60} width={1920} height={1080} defaultProps={{ fromLine: 156, toLine: 182 }} calculateMetadata={kmMetadata} />
    <Composition id="KM-Act6" component={KingsMistress} durationInFrames={600} fps={60} width={1920} height={1080} defaultProps={{ fromLine: 182, toLine: 211 }} calculateMetadata={kmMetadata} />
    <Composition id="KM-8min" component={KingsMistress} durationInFrames={600} fps={60} width={1920} height={1080} defaultProps={{ fromLine: 0, toLine: 99 }} calculateMetadata={kmMetadata} />
    <Composition id="KM-Demo" component={KingsMistress} durationInFrames={600} fps={60} width={1920} height={1080} defaultProps={{ fromLine: 145, toLine: 151 }} calculateMetadata={kmMetadata} />
    <Composition id="ZERO-60" component={Zero60} durationInFrames={3540} fps={60} width={1920} height={1080} />
    {ZERO_ARCS.filter((z) => zeroArcHas(z.arc)).map((z) => <Composition key={z.arc} id={`ZERO-A${String(z.arc).padStart(2, "0")}`} component={ZeroArc} durationInFrames={z.frames} fps={60} width={1920} height={1080} defaultProps={{ arc: z.arc }} />)}
    <Composition id="KM-Full" component={KingsMistress} durationInFrames={600} fps={60} width={1920} height={1080} defaultProps={{ fromLine: 0, toLine: 211 }} calculateMetadata={kmMetadata} />
    <Composition id="GTA-Test25" component={Test25} durationInFrames={TEST25_FRAMES} fps={60} width={1920} height={1080} />
    <Composition id="GTA-Test10" component={Test10} durationInFrames={TEST10_FRAMES} fps={60} width={1920} height={1080} />
    <Composition id="GTA-Sheet" component={GtaSheet} durationInFrames={9} fps={60} width={1920} height={1080} />
    <Composition id="GTA-Film" component={GtaFilm} durationInFrames={GTA_FRAMES} fps={60} width={1920} height={1080} />
    <Composition id="OG-Test20" component={Test20} durationInFrames={TEST20_FRAMES} fps={60} width={1920} height={1080} />
    <Composition id="BC-3D" component={BC3D} durationInFrames={4224} fps={60} width={1920} height={1080} />
    <Composition id="BC-Study" component={BodyCount} durationInFrames={4224} fps={60} width={1920} height={1080} />
    <Composition id="KM-CTA" component={CtaEnd} durationInFrames={432} fps={60} width={1920} height={1080} />
    <Composition id="KM-FaceGrid" component={FaceGrid} durationInFrames={6} fps={60} width={1920} height={1080} />
    <Composition id="TudorCast" component={TudorCast} durationInFrames={1} fps={30} width={1280} height={720} />
    <Composition id="Mistress30" component={Mistress30 as any} durationInFrames={1038} fps={30} width={1920} height={1080} defaultProps={{ withAudio: false }} />
    <Composition id="Mistress30-60fps" component={Mistress30 as any} durationInFrames={2076} fps={60} width={1920} height={1080} defaultProps={{ withAudio: false }} />
    <Composition id="MikoLab-Expressions" component={ExpressionSheet as any} durationInFrames={1} fps={30} width={1280} height={720} />
    <Composition id="MikoLab-T02" component={T02 as any} durationInFrames={1} fps={30} width={1280} height={720} />
    <Composition id="MikoLab-T01" component={T01 as any} durationInFrames={1} fps={30} width={1280} height={720} />
    <Composition id="MikoLab-T10" component={T10 as any} durationInFrames={1} fps={30} width={1280} height={720} />
    <Composition id="MikoLab-T08" component={T08 as any} durationInFrames={1} fps={30} width={1280} height={720} />
    <Composition id="MikoLab-T11" component={T11 as any} durationInFrames={1} fps={30} width={1280} height={720} />
    <Composition id="MikoLab-T05" component={T05 as any} durationInFrames={1} fps={30} width={1280} height={720} />
    <Composition id="MikoLab-T12" component={T12 as any} durationInFrames={1} fps={30} width={1280} height={720} />
    <Composition id="MikoLab-T06" component={T06 as any} durationInFrames={1} fps={30} width={1280} height={720} />
    <Composition id="MikoLab-T03" component={T03 as any} durationInFrames={1} fps={30} width={1280} height={720} />
    <Composition id="Toon3DTest" component={Toon3DTest as any} durationInFrames={150} fps={30} width={1920} height={1080} />
    <Composition id="Preview30" component={Preview30 as any} durationInFrames={900} fps={30} width={1920} height={1080} />
    <Composition id="Preview30-60fps" component={Preview30 as any} durationInFrames={1800} fps={60} width={1920} height={1080} />
    <Composition id="Flat30" component={Flat30 as any} durationInFrames={900} fps={30} width={1920} height={1080} />
    <Composition id="Match10" component={Match10 as any} durationInFrames={300} fps={30} width={1920} height={1080} />
    <Composition id="Match10-60fps" component={Match10 as any} durationInFrames={600} fps={60} width={1920} height={1080} />
    <Composition id="Flat30-60fps" component={Flat30 as any} durationInFrames={1800} fps={60} width={1920} height={1080} />
    <Composition
      id="EpisodePreview"
      component={StyleTestOpening as any}
      durationInFrames={600}
      fps={30}
      width={1920}
      height={1080}
      defaultProps={{ plan: timedPlan }}
    />
    <Composition
      id="Episode"
      component={StyleTestOpening as any}
      durationInFrames={(timedPlan as any).total_frames}
      fps={30}
      width={1920}
      height={1080}
      defaultProps={{ plan: timedPlan }}
    />
    <Composition
      id="SetTest"
      component={SetTest as any}
      durationInFrames={1}
      fps={30}
      width={1920}
      height={1080}
      defaultProps={{ setId: "banquet_hall_day", camera: "slow_push", t: 0.5 }}
    />
    <Composition
      id="CharacterConsistencySheet"
      component={CharacterConsistencySheet as any}
      defaultProps={{ ids: [], look: "miko" }}
      durationInFrames={1}
      fps={30}
      width={1920}
      height={1080}
    />
    <Composition id="Bern-Test" component={TestBern} durationInFrames={BERN_TEST_FRAMES} fps={60} width={1920} height={1080} />
    <Composition id="Bern-Poses" component={BernPoses} durationInFrames={120} fps={60} width={1920} height={1080} />
    <Composition id="Bern-Preview" component={BernPreview} durationInFrames={PREVIEW_FRAMES} fps={60} width={1920} height={1080} />
    <Composition id="Bern-NPC" component={NpcFilm} durationInFrames={FILM_FRAMES} fps={60} width={1920} height={1080} />
    <Composition id="Bern-Thumb" component={NpcThumb} durationInFrames={2} fps={60} width={1920} height={1080} />
  </>
);
