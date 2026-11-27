export const validationShchema = (schema, source = 'body') => (req, res, next) => {
  const input = (source === 'query' ? req.query : req.body) || {}
  const { error, value } = schema.validate(input, {
    abortEarly: false,
    stripUnknown: true,
    convert: true,
  })

  if (error) {
    const details = {}
    for (const item of error.details) {
      details[item.path[0] || source] = item.message
    }
    return res.status(400).json({
      error: 'Kiritilgan ma\'lumotlar noto\'g\'ri',
      details,
    })
  }

  if (source === 'body') {
    req.body = value
  } else {
    req.validatedQuery = value
  }
  next()
}
