import { NextRequest, NextResponse } from 'next/server';
import { getAdminFromRequest } from '@/lib/admin/auth';
import { getAdminStorage } from '@/lib/firebase/admin';

export const runtime = 'nodejs';

function sanitizeFilename(name: string) {
  return name.replace(/[^a-zA-Z0-9._-]/g, '-').toLowerCase();
}

function normalizeBucketName(value: string | undefined): string | null {
  if (!value) return null;
  const cleaned = value
    .trim()
    .replace(/^gs:\/\//, '')
    .replace(/^https?:\/\/storage\.googleapis\.com\//, '')
    .replace(/\/+$/, '');
  return cleaned || null;
}

export async function POST(req: NextRequest) {
  try {
    const admin = await getAdminFromRequest(req);
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get('file');
    const folder = String(formData.get('folder') ?? 'uploads')
      .replace(/\\/g, '/')
      .replace(/\.\./g, '')
      .replace(/^\/+|\/+$/g, '');

    const isFileLike =
      !!file &&
      typeof file === 'object' &&
      'arrayBuffer' in file &&
      typeof (file as Blob).arrayBuffer === 'function' &&
      'name' in file;

    if (!isFileLike) {
      return NextResponse.json({ error: 'File is required.' }, { status: 400 });
    }

    const safeFile = file as File;
    const bytes = await safeFile.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const adminStorage = getAdminStorage();

    const filename = `${folder || 'uploads'}/${Date.now()}-${sanitizeFilename(safeFile.name || 'upload.bin')}`;
    const projectId = process.env.FIREBASE_PROJECT_ID || process.env.FIREBASE_ADMIN_PROJECT_ID || '';
    const configuredBucket = normalizeBucketName(
      process.env.FIREBASE_STORAGE_BUCKET || process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    );
    const candidates = Array.from(
      new Set(
        [configuredBucket, `${projectId}.appspot.com`, `${projectId}.firebasestorage.app`].filter(
          (b): b is string => Boolean(b && b.trim()),
        ),
      ),
    );

    const downloadToken = crypto.randomUUID();

    const attempts: string[] = [];
    for (const bucketName of candidates) {
      try {
        const bucket = adminStorage.bucket(bucketName);
        const storageFile = bucket.file(filename);
        await storageFile.save(buffer, {
          metadata: {
            contentType: safeFile.type || 'application/octet-stream',
            metadata: {
              firebaseStorageDownloadTokens: downloadToken,
            },
          },
          resumable: false,
        });

        // Try to make publicly readable as well if permitted by bucket policy
        try {
          await storageFile.makePublic();
        } catch {
          // Uniform bucket-level access or fine-grained rules handled by token
        }

        const downloadUrl = `https://firebasestorage.googleapis.com/v0/b/${bucketName}/o/${encodeURIComponent(filename)}?alt=media&token=${downloadToken}`;
        return NextResponse.json({ success: true, url: downloadUrl, path: filename, bucket: bucketName });
      } catch (err) {
        const reason = err instanceof Error ? err.message : 'Unknown storage error';
        attempts.push(`${bucketName}: ${reason}`);
      }
    }

    return NextResponse.json(
      {
        error: `Upload failed for all bucket candidates. ${attempts.join(' || ')}`,
      },
      { status: 500 },
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Upload failed.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
