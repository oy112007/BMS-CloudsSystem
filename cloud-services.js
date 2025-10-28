// 云服务SDK集成配置示例

// AWS SDK 配置
const AWS = require('aws-sdk');

// 配置AWS凭证和区域
AWS.config.update({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: process.env.AWS_REGION || 'us-east-1'
});

// 创建S3服务实例
const s3 = new AWS.S3();

// 创建Lambda服务实例
const lambda = new AWS.Lambda();

// Azure SDK 配置
const { BlobServiceClient } = require('@azure/storage-blob');
const { DefaultAzureCredential } = require('@azure/identity');

// 配置Azure Blob Storage客户端
let azureBlobServiceClient;
if (process.env.AZURE_STORAGE_CONNECTION_STRING) {
  // 使用连接字符串（开发环境）
  azureBlobServiceClient = BlobServiceClient.fromConnectionString(
    process.env.AZURE_STORAGE_CONNECTION_STRING
  );
} else {
  // 使用托管身份（生产环境）
  const credential = new DefaultAzureCredential();
  azureBlobServiceClient = new BlobServiceClient(
    `https://${process.env.AZURE_STORAGE_ACCOUNT}.blob.core.windows.net`,
    credential
  );
}

// Google Cloud SDK 配置
const { Storage } = require('@google-cloud/storage');

// 配置Google Cloud Storage客户端
let googleStorage;
if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
  // 使用服务账号密钥文件
  googleStorage = new Storage({
    keyFilename: process.env.GOOGLE_APPLICATION_CREDENTIALS
  });
} else {
  // 使用默认凭证（Google Cloud环境中）
  googleStorage = new Storage();
}

// 云存储服务封装示例
const cloudStorageService = {
  // AWS S3示例操作
  async uploadToS3(bucketName, key, body) {
    try {
      const params = {
        Bucket: bucketName,
        Key: key,
        Body: body
      };
      const result = await s3.upload(params).promise();
      console.log(`文件已上传至 ${result.Location}`);
      return result;
    } catch (error) {
      console.error('S3上传失败:', error);
      throw error;
    }
  },

  // Azure Blob Storage示例操作
  async uploadToAzureBlob(containerName, blobName, body) {
    try {
      const containerClient = azureBlobServiceClient.getContainerClient(containerName);
      const blockBlobClient = containerClient.getBlockBlobClient(blobName);
      const result = await blockBlobClient.upload(body, body.length);
      console.log(`Blob已上传，ETag: ${result.etag}`);
      return result;
    } catch (error) {
      console.error('Azure Blob上传失败:', error);
      throw error;
    }
  },

  // Google Cloud Storage示例操作
  async uploadToGCS(bucketName, fileName, body) {
    try {
      const bucket = googleStorage.bucket(bucketName);
      const file = bucket.file(fileName);
      await file.save(body);
      console.log(`文件已上传至gs://${bucketName}/${fileName}`);
      return { bucket: bucketName, name: fileName };
    } catch (error) {
      console.error('GCS上传失败:', error);
      throw error;
    }
  }
};

// 环境变量配置建议
const envConfigTemplate = `
# AWS 配置
AWS_ACCESS_KEY_ID=your-access-key
AWS_SECRET_ACCESS_KEY=your-secret-key
AWS_REGION=us-east-1

# Azure 配置
# 方式1：使用连接字符串（开发环境）
AZURE_STORAGE_CONNECTION_STRING=your-connection-string

# 方式2：使用账户名（与托管身份配合使用，生产环境）
AZURE_STORAGE_ACCOUNT=your-storage-account

# Google Cloud 配置
# 服务账号密钥文件路径（开发环境）
GOOGLE_APPLICATION_CREDENTIALS=path/to/key.json

# 云服务通用配置
DEFAULT_CLOUD_PROVIDER=aws # 可选: aws, azure, gcp
`;

module.exports = {
  AWS,
  s3,
  lambda,
  azureBlobServiceClient,
  googleStorage,
  cloudStorageService,
  envConfigTemplate
};