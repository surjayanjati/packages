export class StoragePathMapper {
    private readonly folderMap: Record<string, string>;

    constructor(customMap: Record<string, string> = {}) {
        this.folderMap = {
            meals: "meals",
            documents: "documents",
            avatars: "avatars",
            uploads: "uploads",
            ...customMap,
        };
    }

    getPath(key: string, userId: string, filename: string): string {
        const folder = this.folderMap[key] ?? key;
        return `${userId}/${folder}/${Date.now()}-${filename}`;
    }
}
