import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import {
  exportRepoAsZip,
  generateRemotionRepoFiles,
} from './remotionGenerator';
import { DEFAULT_RAILROAD_PROJECT } from '../data/railroadStoryboard';

test('generateRemotionRepoFiles emits complete Remotion + R3F + YouTube CI repository structure', () => {
  const files = generateRemotionRepoFiles(DEFAULT_RAILROAD_PROJECT);
  const paths = files.map((f) => f.path);

  assert.ok(paths.includes('src/data/storyboard.json'));
  assert.ok(paths.includes('src/data/audio-manifest.json'));
  assert.ok(paths.includes('src/index.ts'));
  assert.ok(paths.includes('src/Root.tsx'));
  assert.ok(paths.includes('src/MainComposition.tsx'));
  assert.ok(paths.includes('src/scenes/CanyonTrackScene.tsx'));
  assert.ok(paths.includes('src/components/CharacterBillboard.tsx'));
  assert.ok(paths.includes('src/components/KineticCaptions.tsx'));
  assert.ok(paths.includes('scripts/generate-tts.mjs'));
  assert.ok(paths.includes('scripts/upload-youtube.mjs'));
  assert.ok(paths.includes('.github/workflows/render-and-upload-youtube.yml'));
  assert.ok(paths.includes('package.json'));
  assert.ok(paths.includes('tsconfig.json'));

  const storyboardFile = files.find((f) => f.path === 'src/data/storyboard.json');
  assert.ok(storyboardFile);
  const parsed = JSON.parse(storyboardFile.content);
  assert.equal(parsed.length, DEFAULT_RAILROAD_PROJECT.shots.length);
  assert.equal(parsed[0].startFrame, 0);
  assert.equal(parsed[1].startFrame, 90);

  const rootFile = files.find((f) => f.path === 'src/Root.tsx');
  assert.ok(rootFile?.content.includes('durationInFrames={1020}'));
  assert.ok(rootFile?.content.includes('width={1080}'));
  assert.ok(rootFile?.content.includes('height={1920}'));

  const workflow = files.find(
    (f) => f.path === '.github/workflows/render-and-upload-youtube.yml',
  );
  assert.ok(workflow?.content.includes('YOUTUBE_REFRESH_TOKEN'));
  assert.ok(workflow?.content.includes('scripts/upload-youtube.mjs'));
  assert.ok(workflow?.content.includes('scripts/generate-tts.mjs'));
  assert.ok(workflow?.content.includes('npm run build'));

  const uploader = files.find((f) => f.path === 'scripts/upload-youtube.mjs');
  assert.ok(uploader?.content.includes('googleapis.com/upload/youtube/v3/videos'));
  assert.ok(uploader?.content.includes('#Shorts'));
});

test('exportRepoAsZip bundles human voiceover audio files and updates audio-manifest.json', async () => {
  const firstShot = DEFAULT_RAILROAD_PROJECT.shots[0];
  const fakeMp3Base64 = Buffer.from('ID3demoMP3data').toString('base64');

  const blob = await exportRepoAsZip(DEFAULT_RAILROAD_PROJECT, {
    [firstShot.id]: {
      shotId: firstShot.id,
      voiceName: 'Andrew',
      style: 'Documentary narrator',
      narrationText: firstShot.narration,
      audioBase64: fakeMp3Base64,
      mimeType: 'audio/mpeg',
    },
  });

  const zip = await JSZip.loadAsync(await blob.arrayBuffer());
  const manifestText = await zip.file('src/data/audio-manifest.json')?.async('string');
  assert.ok(manifestText);
  const manifest = JSON.parse(manifestText);
  assert.equal(manifest[firstShot.id].file, `audio/${firstShot.id}.mp3`);
  assert.equal(manifest[firstShot.id].voiceName, 'Andrew');

  const mp3Bytes = await zip.file(`public/audio/${firstShot.id}.mp3`)?.async('uint8array');
  assert.ok(mp3Bytes);
  assert.equal(Buffer.from(mp3Bytes).toString('utf8'), 'ID3demoMP3data');
});


test('MOVIE_CATALOG contains all 51 complete Video-as-Code parables with valid scenes', async () => {
  const { MOVIE_CATALOG } = await import('../data/movieCatalog');
  const { deriveSharedSceneParameters } = await import('./thermalPhysics');
  assert.equal(MOVIE_CATALOG.length, 51);

  const sceneTypes = new Set(MOVIE_CATALOG.map((m) => m.sceneType));
  assert.equal(sceneTypes.size, 51, 'Each of the 51 movies should map to its own sceneType');

  for (const movie of MOVIE_CATALOG) {
    assert.ok(movie.shots.length >= 6, `${movie.id} should have at least 6 shots`);
    if (movie.sceneType !== 'railroad') {
      for (const shot of movie.shots) {
        assert.ok(
          shot.cameraTo.z >= 8.5,
          `${movie.id}/${shot.id} cameraTo.z (${shot.cameraTo.z}) should be >= 8.5 for 9:16 framing`,
        );
        const shared = deriveSharedSceneParameters(movie, shot);
        assert.ok(shared.stressLevel >= 0 && shared.stressLevel <= 1);
        assert.ok(shared.flowSpeed > 0);
        assert.ok(shared.eventTriggerFrame >= 0);
      }
    }
    const generated = generateRemotionRepoFiles(movie);
    const sb = generated.find((f) => f.path === 'src/data/storyboard.json');
    assert.ok(sb);
    const parsed = JSON.parse(sb.content);
    assert.equal(parsed.length, movie.shots.length);
  }
});
