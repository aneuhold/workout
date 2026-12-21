import capacitorConfig from '../../../capacitor.config.ts';
import androidProjectService from '../../services/AndroidProject.service.ts';
import playReleaseService from './PlayRelease.service.ts';
import releaseNotesService from './ReleaseNotes.service.ts';
import { type PlayReleaseRequest, PlayTrack } from './types.ts';

/**
 * Where merges land. Every track receives the same build, so testers on any of
 * them stay current without a Play Console visit.
 */
const TARGET_TRACKS: PlayReleaseRequest['tracks'] = [
  PlayTrack.InternalTesting,
  PlayTrack.ClosedTesting
];

const main = async (): Promise<void> => {
  const { appId } = capacitorConfig;
  if (!appId) {
    throw new Error('capacitor.config.ts has no appId, so there is no package to publish to.');
  }

  await playReleaseService.publish({
    packageName: appId,
    bundlePath: androidProjectService.aabPath,
    tracks: TARGET_TRACKS,
    release: releaseNotesService.read()
  });
};

await main();
