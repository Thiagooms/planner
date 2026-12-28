export const count = (total: number, singular: string, plural: string) =>
  `${total} ${total === 1 ? singular : plural}`;
