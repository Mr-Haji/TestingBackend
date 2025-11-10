import { reqUser, xRequest } from "@defs/request";
import multerS3 from "multer-s3";
import { ensureUser, genString } from "./misc";
import multer, { StorageEngine } from "multer";
import ClientError from "@linked/errors/ClientError";
import { s3 } from "./s3";
// import { v2 as cloudinary } from "cloudinary";
// import { CloudinaryStorage } from "multer-storage-cloudinary";

const tmpImgStorage = multerS3({
  s3: s3,
  bucket: process.env.AWS_BUCKET!,
  acl: "public-read",
  metadata: (req, file, cb) => {
    cb(null, { env: process.env.APP_ENV, ownerId: ensureUser((req as xRequest).user)._id, timestamp: `${Date.now()}` });
  },
  key: (req, file, cb) => {
    const ext = file.originalname.split(".").slice(-1)?.[0] || "png";

    const filePath = `${process.env.APP_ENV}/tmp/img-${Date.now()}-${ensureUser((req as xRequest).user)._id}-${genString(
      "",
      5
    )}.${ext}`;
    cb(null, filePath);
  },
});

const tmpAudioStorage = multerS3({
  s3: s3,
  bucket: process.env.AWS_BUCKET!,
  acl: "public-read",
  contentType: multerS3.AUTO_CONTENT_TYPE,
  metadata: (req, file, cb) => {
    cb(null, { env: process.env.APP_ENV, ownerId: ensureUser((req as xRequest).user)._id, timestamp: `${Date.now()}` });
  },
  key: (req, file, cb) => {
    const ext = file.originalname.split(".").slice(-1)?.[0] || "wav";

    const filePath = `${process.env.APP_ENV}/audios/audio-${Date.now()}-${ensureUser((req as xRequest).user)._id}-${genString(
      "",
      5
    )}.${ext}`;
    cb(null, filePath);
  },
});

const fileStorage = multerS3({
  s3: s3,
  acl: "public-read",
  bucket: process.env.AWS_BUCKET!,
  metadata: (req, file, cb) => {
    cb(null, { env: process.env.APP_ENV, ownerId: ensureUser((req as xRequest).user)._id, timestamp: `${Date.now()}` });
  },
  key: (req, file, cb) => {
    const ext = file.originalname.split(".").slice(-1)?.[0] || "file";
    const filePath = `${process.env.APP_ENV}/files/file-${Date.now()}-${ensureUser((req as xRequest).user)._id}-${genString(
      "",
      5
    )}.${ext}`;
    cb(null, filePath);
  },
});

// export const tmpImgStorage = new CloudinaryStorage({
//   cloudinary,
//   params: {
//     // @ts-ignore
//     folder: `${process.env.APP_ENV}/tmp`,
//     format: "png",
//     public_id: (req, file) => {
//     const user = ensureUser((req as xRequest).user);
//     return `img-${Date.now()}-${user._id}`;
//     },
//   },
// });

// export const fileStorage = new CloudinaryStorage({
//   cloudinary,
//   params: {
//     // @ts-ignore
//     folder: `${process.env.APP_ENV}/files`,
//     public_id: (req, file) => {
//       const ext = file.originalname.split(".").slice(-1)?.[0] || "file";
//       const user = ensureUser((req as xRequest).user);
//       return `file-${Date.now()}-${user._id}.${ext}`;
//     },
//   },
// });

// export const tmpAudioStorage = new CloudinaryStorage({
//   cloudinary,
//   params: {
//     // @ts-ignore
//     folder: `${process.env.APP_ENV}/tmp`,
//     resource_type: "auto",
//     format: "wav",
//     public_id: (req, file) => {
//       const user = ensureUser((req as xRequest).user);
//       return `audio-${Date.now()}-${user._id}`;
//     },
//   },
// });

const imageFilter = (req: any, file: any, cb: any) => {
  if (["image/png", "image/jpg", "image/jpeg", "image/x-icon"].includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(null, false);
    return cb(new ClientError("Only .png, .ico, .jpg and .jpeg formats allowed"));
  }
};

const fileFilter = (req: any, file: any, cb: any) => {
  if (["image/png", "image/jpg", "image/jpeg", "application/pdf", "application/msword"].includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(null, false);
    return cb(new ClientError("Only .pdf .doc .png, .jpg and .jpeg formats allowed"));
  }
};

const audioFilter = (req: any, file: any, cb: any) => {
  if (["audio/wav"].includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(null, false);
    return cb(new ClientError("Only .wav formats allowed"));
  }
};

export const acceptImage = multer({
  limits: { fileSize: 5_500_000, files: 1, fields: 0 }, // 4mb max
  storage: tmpImgStorage,
  fileFilter: imageFilter,
}).single("image");

export const acceptFile = multer({
  limits: { fileSize: 10_500_000, files: 1, fields: 0 }, // 9mb max
  storage: fileStorage,
  fileFilter,
}).single("file");

export const acceptAudio = multer({
  limits: { fileSize: 3_000_000, files: 1, fields: 0 }, // 2mb max
  storage: tmpAudioStorage,
  fileFilter: audioFilter,
}).single("audio");
