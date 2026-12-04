import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export const YOUTUBE_SCOPES = [
  'https://www.googleapis.com/auth/youtube.upload',
  'https://www.googleapis.com/auth/youtube.readonly',
] as const;

export interface YouTubeChannelInfo {
  id: string;
  title: string;
  handle?: string;
  thumbnailUrl?: string;
}

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

const provider = new GoogleAuthProvider();
for (const scope of YOUTUBE_SCOPES) {
  provider.addScope(scope);
}

let isSigningIn = false;
let cachedAccessToken: string | null = null;

export function initYouTubeAuth(
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthCleared?: () => void,
) {
  return onAuthStateChanged(auth, (user: User | null) => {
    if (user && cachedAccessToken) {
      onAuthSuccess?.(user, cachedAccessToken);
    } else if (!isSigningIn) {
      cachedAccessToken = null;
      onAuthCleared?.();
    }
  });
}

export async function connectYouTubeAccount(): Promise<{
  user: User;
  accessToken: string;
  channel: YouTubeChannelInfo | null;
}> {
  isSigningIn = true;
  try {
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Could not obtain YouTube access permission from Google sign-in.');
    }
    cachedAccessToken = credential.accessToken;
    const channel = await fetchMyYouTubeChannel(cachedAccessToken).catch(() => null);
    return { user: result.user, accessToken: cachedAccessToken, channel };
  } finally {
    isSigningIn = false;
  }
}

export async function disconnectYouTubeAccount(): Promise<void> {
  cachedAccessToken = null;
  await auth.signOut();
}

export function getYouTubeAccessToken(): string | null {
  return cachedAccessToken;
}

export async function fetchMyYouTubeChannel(
  accessToken: string,
): Promise<YouTubeChannelInfo | null> {
  const res = await fetch(
    'https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true',
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  );
  if (!res.ok) {
    return null;
  }
  const data = await res.json();
  const item = data?.items?.[0];
  if (!item) return null;
  return {
    id: item.id,
    title: item.snippet?.title ?? 'YouTube Channel',
    handle: item.snippet?.customUrl,
    thumbnailUrl: item.snippet?.thumbnails?.default?.url,
  };
}

export async function uploadVideoToYouTube(params: {
  accessToken: string;
  videoBlob: Blob;
  title: string;
  description: string;
  privacyStatus: 'unlisted' | 'private' | 'public';
  onProgress?: (pct: number) => void;
}): Promise<{ videoId: string; url: string }> {
  const {
    accessToken,
    videoBlob,
    title,
    description,
    privacyStatus,
    onProgress,
  } = params;

  const contentType = videoBlob.type || 'video/webm';

  const initRes = await fetch(
    'https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json; charset=UTF-8',
        'X-Upload-Content-Length': String(videoBlob.size),
        'X-Upload-Content-Type': contentType,
      },
      body: JSON.stringify({
        snippet: {
          title: title.slice(0, 100),
          description: description.slice(0, 4900),
          categoryId: '28',
          tags: ['Shorts', 'Engineering', 'Physics', 'Animation'],
        },
        status: {
          privacyStatus,
          selfDeclaredMadeForKids: false,
        },
      }),
    },
  );

  if (!initRes.ok) {
    const errText = await initRes.text().catch(() => '');
    throw new Error(
      `YouTube upload init failed (${initRes.status}): ${errText || initRes.statusText}`,
    );
  }

  const uploadUrl = initRes.headers.get('location');
  if (!uploadUrl) {
    throw new Error('YouTube upload did not return a resumable upload location.');
  }

  onProgress?.(25);

  const uploadRes = await fetch(uploadUrl, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': contentType,
    },
    body: videoBlob,
  });

  if (!uploadRes.ok) {
    const errText = await uploadRes.text().catch(() => '');
    throw new Error(
      `YouTube video upload failed (${uploadRes.status}): ${errText || uploadRes.statusText}`,
    );
  }

  onProgress?.(100);

  const uploaded = await uploadRes.json();
  const videoId = String(uploaded.id || '');
  return {
    videoId,
    url: `https://youtube.com/shorts/${videoId}`,
  };
}
