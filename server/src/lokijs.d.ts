declare module 'lokijs' {
  interface CollectionOptions<T> {
    indices?: (keyof T)[];
  }

  interface Collection<T> {
    insert(doc: Omit<T, 'meta' | '$loki'>): T;
    findOne(query: Partial<T>): T | null;
    find(query?: Partial<T>): T[];
    update(doc: T): void;
    remove(doc: T): void;
  }

  class Loki {
    constructor(filename: string);
    addCollection<T>(name: string, options?: CollectionOptions<T>): Collection<T>;
    getCollection<T>(name: string): Collection<T> | null;
  }

  export = Loki;
}
