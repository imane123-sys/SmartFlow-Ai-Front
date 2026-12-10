export const ATTACHMENT_ALLOWED_EXTENSIONS = Object.freeze([
  'jpg',
  'jpeg',
  'png',
  'webp',
  'pdf',
  'txt',
  'csv',
  'docx',
  'xlsx',
  'log'
])

export const ATTACHMENT_MAX_FILE_SIZE = 10 * 1024 * 1024

export const ATTACHMENT_ACCEPT = ATTACHMENT_ALLOWED_EXTENSIONS
  .map((extension) => `.${extension}`)
  .join(',')

export const validateAttachmentFile = (file) => {
  if (!file) {
    return { valid: false, error: 'Veuillez sélectionner un fichier.' }
  }

  const extension = file.name?.includes('.')
    ? file.name.split('.').pop().toLowerCase()
    : ''

  if (!ATTACHMENT_ALLOWED_EXTENSIONS.includes(extension)) {
    return {
      valid: false,
      error: `Format .${extension || 'inconnu'} non autorisé. Formats acceptés : ${ATTACHMENT_ALLOWED_EXTENSIONS.join(', ')}`
    }
  }

  if (file.size > ATTACHMENT_MAX_FILE_SIZE) {
    return {
      valid: false,
      error: 'La taille du fichier ne doit pas dépasser 10 Mo.'
    }
  }

  return { valid: true, error: '' }
}
