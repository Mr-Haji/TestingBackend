import ClientError from "@linked/errors/ClientError";
import multer from "multer";

export const excelFileFilter = (req: any, file: any, cb: any) => {
  if (
    [
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "application/vnd.ms-excel",
      // "text/csv",
    ].includes(file.mimetype)
  ) {
    cb(null, true);
  } else {
    cb(null, false);
    return cb(new ClientError("Only .xlsx and .xls formats allowed"));
  }
};

export const acceptExcelFile = multer({
  limits: { fileSize: 3_145_728, files: 1, fields: 0 }, // 3mb max
  storage: multer.memoryStorage(),
  fileFilter: excelFileFilter,
}).single("file");

export const acceptSnapshotFile = multer({
  limits: { files: 1, fields: 3 },
  storage: multer.memoryStorage(),
}).single("file");
