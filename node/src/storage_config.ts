import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";

export class StorageConfig {
    private readonly s3: S3Client;

    constructor(
        private readonly bucket: string,
        private readonly region: string = "ap-southeast-2",
        accessKeyId?: string,
        secretAccessKey?: string,
    ) {
        if (!bucket) {
            throw new Error("bucket is required");
        }
        this.s3 = new S3Client({
            region: this.region,
            ...(accessKeyId && secretAccessKey
                ? { credentials: { accessKeyId, secretAccessKey } }
                : {}),
        });
    }

    async upload(
        fileBytes: Buffer,
        key: string,
        contentType?: string,
    ): Promise<string> {
        await this.s3.send(
            new PutObjectCommand({
                Bucket: this.bucket,
                Key: key,
                Body: fileBytes,
                ...(contentType ? { ContentType: contentType } : {}),
            }),
        );
        return `https://${this.bucket}.s3.${this.region}.amazonaws.com/${key}`;
    }
}
