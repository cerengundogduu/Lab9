export function applyToJSONTransform(schema) {
  schema.set("toJSON", {
    virtuals: true,
    versionKey: false,
    transform(_doc, ret) {
      if (ret._id) {
        ret.id = ret._id.toString();
        delete ret._id;
      }
      delete ret.passwordHash;
      delete ret.titleNormalized;
      return ret;
    },
  });
}