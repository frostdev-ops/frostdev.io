export interface Env {
  REGISTRY_BUCKET: R2Bucket;
  REGISTRY_PUSH_TOKEN?: string;
  REGISTRY_PUSH_USER?: string;
  R2_PUBLIC_BASE_URL?: string;
  R2_KEY_PREFIX?: string;
  ALLOWED_REPO_PREFIXES?: string;
  ALLOWED_REPOS?: string;
  REGISTRY_REALM?: string;
  UPLOAD_PART_SIZE_BYTES?: string;
}

export type OciErrorCode =
  | 'BLOB_UNKNOWN'
  | 'BLOB_UPLOAD_INVALID'
  | 'BLOB_UPLOAD_UNKNOWN'
  | 'DIGEST_INVALID'
  | 'DIGEST_UNSUPPORTED'
  | 'MANIFEST_BLOB_UNKNOWN'
  | 'MANIFEST_INVALID'
  | 'MANIFEST_UNKNOWN'
  | 'NAME_INVALID'
  | 'NAME_UNKNOWN'
  | 'RANGE_NOT_SATISFIABLE'
  | 'SIZE_INVALID'
  | 'TAG_INVALID'
  | 'UNAUTHORIZED'
  | 'UNSUPPORTED'
  | 'INTERNAL_ERROR';

export interface OciErrorEntry {
  code: OciErrorCode;
  message: string;
  detail?: unknown;
}

export interface Sha256StateSnapshot {
  h: number[];
  buf: string;
  totalBytes: number;
}

export interface UploadedPartRecord {
  partNumber: number;
  etag: string;
  size: number;
}

export interface UploadSession {
  uuid: string;
  repo: string;
  createdAt: string;
  updatedAt: string;
  bytesReceived: number;
  partSize: number;
  multipartUploadId: string | null;
  stagingKey: string;
  parts: UploadedPartRecord[];
  tailSize: number;
  tailSeq?: number;
  sha256State: Sha256StateSnapshot;
}

export interface TagPointer {
  digest: string;
  mediaType: string;
  size: number;
  updatedAt: string;
}

export type ParsedRoute =
  | { kind: 'ping' }
  | { kind: 'token' }
  | { kind: 'cleanup' }
  | { kind: 'tags-list'; repo: string }
  | { kind: 'manifest'; repo: string; reference: string }
  | { kind: 'blob-upload-start'; repo: string }
  | { kind: 'blob-upload-session'; repo: string; uuid: string }
  | { kind: 'blob'; repo: string; digest: string }
  | { kind: 'not-found' };

export interface CleanupResult {
  scanned: number;
  cleaned: number;
  abortedMultipart: number;
  deletedObjects: number;
  errors: number;
}
