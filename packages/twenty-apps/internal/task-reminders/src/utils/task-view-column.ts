export const taskViewColumn = (
  universalIdentifier: string,
  fieldMetadataUniversalIdentifier: string,
  position: number,
  size: number,
) => ({
  universalIdentifier,
  fieldMetadataUniversalIdentifier,
  position,
  isVisible: true,
  size,
});
