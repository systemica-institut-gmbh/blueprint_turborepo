export interface MongoConfig {
  DB_URL?: string;
  DB_URL_DEVELOPMENT?: string;
  DB_TIMEOUT?: string | number;
  DB_POOL_SIZE?: string | number;
  DB_TEST_REPLSET_COUNT?: string | number;
  DB_TEST_INSTANCE_PORTS?: string | number[];
}

export interface ResolvedMongoConfig {
  DB_URL: string;
  DB_URL_DEVELOPMENT: string;
  DB_TIMEOUT: number;
  DB_POOL_SIZE: number;
  DB_TEST_REPLSET_COUNT: number;
  DB_TEST_INSTANCE_PORTS: number[];
}
