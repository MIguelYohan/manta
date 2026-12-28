import path from 'node:path';
import multer from 'multer';

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const ALLOWED_MIME_TYPES = new Set([
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
]);

const ALLOWED_EXTENSIONS = new Set(['.pdf', '.doc', '.docx']);

const storage = multer.memoryStorage();

function fileFilter(_req, file, cb) {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const isMimeAllowed = ALLOWED_MIME_TYPES.has(file.mimetype);
    const isExtAllowed = ALLOWED_EXTENSIONS.has(ext);

    if (!isMimeAllowed || !isExtAllowed) {
        const error = new Error(
            'Formato de arquivo inválido. Envie apenas currículos nos formatos PDF, DOC ou DOCX.'
        );
        error.code = 'INVALID_FILE_TYPE';
        return cb(error, false);
    }

    return cb(null, true);
}

const upload = multer({
    storage,
    limits: {
        fileSize: MAX_FILE_SIZE_BYTES
    },
    fileFilter
});

/**
 * Middleware para upload opcional de currículo via multipart/form-data (campo `resume`).
 * Quando a requisição é JSON puro, o multer passa adiante sem interferir.
 */
export function uploadResumeMiddleware(req, res, next) {
    const singleUpload = upload.single('resume');

    singleUpload(req, res, (err) => {
        if (!err) {
            return next();
        }

        if (err instanceof multer.MulterError) {
            if (err.code === 'LIMIT_FILE_SIZE') {
                return res.status(400).json({
                    status: 'error',
                    message: 'O arquivo de currículo excede o limite máximo permitido de 5 MB.'
                });
            }

            if (err.code === 'LIMIT_UNEXPECTED_FILE') {
                return res.status(400).json({
                    status: 'error',
                    message: "Campo de arquivo inesperado. Utilize o campo 'resume' para enviar o currículo."
                });
            }

            return res.status(400).json({
                status: 'error',
                message: `Erro no upload do arquivo: ${err.message}`
            });
        }

        if (err.code === 'INVALID_FILE_TYPE') {
            return res.status(400).json({
                status: 'error',
                message: err.message
            });
        }

        return res.status(400).json({
            status: 'error',
            message: 'Não foi possível processar o arquivo enviado.'
        });
    });
}

export default uploadResumeMiddleware;
