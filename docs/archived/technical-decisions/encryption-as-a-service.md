# **Vault Transit Engine**

## **Overview:**

The Transit Engine in HashiCorp Vault provides a service for encrypting and
decrypting data without storing it. This is ideal for scenarios where
applications need to handle sensitive data but should not manage encryption keys
directly. The Transit Engine supports encryption, decryption, and key management
functionalities, offering a centralized way to handle cryptographic operations.

## **Nomenclature:**

- **Vault Server:**
  - **Core:** Manages encryption keys and operations related to the Transit
    Engine.
  - **Transit Secrets Engine:** Handles cryptographic operations such as
    encryption and decryption.
- **Client:**
  - **API:** Interacts with the Transit Engine to perform cryptographic
    operations.
  - **CLI/UI:** Provides command-line and graphical interfaces for interacting
    with the Transit Engine.
- **Keys:**
  - **Master Key/Root Key:** Used to encrypt Encryption Keys (KEK).
  - **Encryption Keys:** Used for encrypting and decrypting data (DEK).
  - **Key Versions:** Each key has multiple versions for rotation and
    management.

## **Architecture:**

1. **Apply Encryption plugin (/backend/plugins/applyEncryption)**:
   1. We've developed a custom plugin that enhances Mongoose's functionality to
      support encrypted field queries. By modifying pre and post hooks, we've
      extended methods like
      `find, findOne, findById, findOneAndUpdate, updateOne, and updateMany to handle encrypted data.`
   2. The plugin automatically adds a new field named \_ct of type Buffer to any
      schema it's attached to. This field stores encrypted data in a binary
      format.
   3. **Encryption Process:**
      1. **Pre-save Hook:** Before saving a document, we encrypt all fields
         marked as "personal" and store the encrypted values in the database.
      2. **Error Handling:** To prevent issues caused by incorrect metadata,
         we've implemented a pre-validation hook that catches and handles errors
         related to encryption.
2. **Md5 Hashing:**
   1. **Challenge of Encrypted Field Queries:** The encryption process utilizes
      the **gcm-256** algorithm, which generates a unique random nonce (number
      used once) for each encryption. This creates a crucial challenge: same
      plaintexts will always result in different encrypted outputs due to the
      varying nonces. This inconsistency makes querying encrypted fields
      problematic because searching for a specific value becomes unreliable.
   2. **Solution: MD5 Hashing for Consistent Comparisons :**

      To address this issue, we've implemented a two-pronged approach:
      1. **Encryption:** All data is encrypted using the `gcm-256` algorithm and
         stored within the newly created `_ct</ field (type: Buffer)` for secure
         data protection.
      2. **MD5 Hashing:** Alongside encryption, a separate MD5 hash is generated
         for each data field. This hash serves as a consistent identifier for
         querying purposes.

   3. **Querying Mechanism:** When performing a query on an encrypted field, the
      plugin follows these steps:
      1. The query value is first hashed using MD5.
      2. The hashed value is then compared to the corresponding field's MD5 hash
         stored in the database.
      3. If the hashes match, the plugin retrieves the encrypted data (stored in
         the \_ct field) and decrypts it to reveal the original data for further
         processing.

3. **Bcrypt hashing:**
   1. Fields marked as "secrets" are hashed using bcrypt.js with 10 salt rounds
      to enhance security. Unlike "personal" fields, "secrets" are not stored in
      the \_ct field and are not directly queryable. This design choice is
      intentional to prevent unauthorized access to sensitive information.
   2. To verify the correctness of a secret field, we have to go with the
      traditional bcrypt compare function.

4. **EncryptionDataProcessor:**
   1. The **encryptDataProcessor** is located in
      **/backend/api/processors/encryption/subprocessors/encryptDataProcessor**
      and is utilized in the **applyEncryption** plugin to manage the encryption
      of plain text data. It requires three essential arguments:
      1. **plainText**: The text to be encrypted.
      2. **originalType**: The original data type of the plain text (default:
         string). This information is used for typecasting later.
      3. **userContext**: A unique identifier (typically the document's \_id)
         used to securely derive cryptographic keys from a given input.
   2. This processor creates a payload for the transit/encrypt/${encryptionKey}
      API call. The payload includes the Base64-encoded plain text and user
      context. It encrypts the plain text using a secure algorithm and returns
      the ciphertext along with metadata about the encryption process, such as
      the key version.
5. **decryptionDataProcessor:**
   1. The **decryptDataProcessor** is located in
      **/backend/api/processors/encryption/subprocessors/decryptDataProcessor**
      and is used in the **applyEncryption** plugin to handle the decryption of
      ciphertext. It requires two arguments:
      1. **cipherText**: The ciphertext to be decrypted.
      2. **userContext**: The document **\_id** used in the
         **encryptDataProcessor** during the encryption process.
   2. This processor creates a payload for the
      **transit/encrypt/${encryptionKey}** API call. The payload includes the
      Base64-encoded user context and ciphertext. It returns the plain text by
      using the appropriate key version internally.
6. **decryptDocumentProcessor (/backend/api/processors/encryption**) :
   1. This processor takes the \_ct field, which contains a buffer of encrypted
      text. It extracts the buffer and decrypts all the values by looping
      through them. It requires three arguments:
      1. **document**: The document being processed.
      2. **userContext**: Used for decryption.
      3. **reEncryption**: An optional argument, defaulting to false. When set
         to true, the processor returns the encrypted data, which is useful for
         the re-encryption processor in key detection.
   2. After looping through and decrypting the values, the processor sets the
      \_ct field to undefined, ensuring we have clean data without any extra
      fields.

7. **encryptQueryProcessor**
   1. **encryptQueryProcessor** is located in
      **/backend/api/processors/encryption/encryptQueryProcessor** employed in
      various query methods like find, findOne, updateOne, etc. Its primary role
      is to preprocess queries by hashing fields marked as "personal" using MD5.
      This ensures that queries and the corresponding encrypted data are
      comparable.
   2. For instance, if the email field in a schema is designated as "personal,"
      it's stored in encrypted form within the \_ct field while its hash is
      maintained in the original email field. When querying the email field
      (e.g., **email \= <testing@gmail.com>**), the query value is first hashed
      using MD5 to align with the stored hashed value, facilitating accurate
      comparisons.

8. **getEncryptedCtFieldsProcessor ( /backend/api/processors/encryption) :
   getEncryptedCtFieldsProcessor** is used in update methods like
   findOneAndUpdate, updateOne, and updateMany. Its primary purpose is to
   extract all encrypted fields stored within the \_ct field.
   1. **Example:** Consider a user document in MongoDB where email and userRole
      are marked as "personal." These fields are encrypted and stored in the
      \_ct field, while their hashes are stored in the corresponding fields. To
      update the userRole, the following steps are taken:
      1. **Extract Encrypted Fields:** The **getEncryptedCtFieldsProcessor** is
         invoked to retrieve all encrypted fields stored in the \_ct field.
      2. **Update Hashed Values:** The hashed values of the fields being updated
         (e.g., userRole) are modified to reflect the new values.
      3. **Update Encrypted Fields:** The extracted encrypted fields values are
         passed to the **updateEncryptedFieldsProcessor**, which overwrites the
         relevant encrypted data within the \_ct field.
      4. **Update Document:** The entire document, now containing the updated
         hashed values and the newly encrypted fields, is saved back to the
         database.

9. **updateEncryptedFieldsProcessor ( /backend/api/processors/encryption** **) :
   updateEncryptedFieldsProcessor** is a processor responsible for updating
   encrypted fields within the \_ct field. It takes a list of encrypted fields
   as input and overwrites their values with the corresponding new values. Once
   the updates are complete, the updated \_ct field is stored back in the
   database.

10. **encryptCtFieldsForBulkUpdateProcessor**
    **(/backend/api/processors/encryption**) :
    **encryptCtFieldsForBulkUpdateProcessor** is a specialized processor
    designed for the updateMany method. It takes a list of update values and a
    query as input. This processor first retrieves all documents matching the
    specified query. Then, for each document, it extracts the existing encrypted
    fields from the \_ct field and overwrites them with the new values. Finally,
    each individual document is updated using the updateOne function, ensuring
    that all modifications are applied consistently.

11. **Additional layer of security:**
    1. The **reEncryptionSchema** model is created to store the secret, which
       will be seeded inside **seedInitialData**. Within seedInitialData, we
       call **reEncryptionSecretSeeder** to populate the secret in the database.
    2. The reEncryptionSecretSeeder retrieves the value from the .env file using
       **RE_ENCRYPTION_SECRET** and seeds that secret in a hashed format.
    3. When we access routes that require this additional security layer, we
       need to include the secret in the headers under **x-reencryption-token**

12. **rotateKeyProcessor**
    (**/backend/api/processors/encryption/subprocessors**): This processor calls
    the Vault Transit API to rotate the key at the endpoint
    **transit/keys/KEY_NAME/rotate.**
13. **testKeyRotationProcessor** (**/backend/api/processors/test)**: This
    processor contains a small set of test data that is encrypted using the
    **encryptDataProcessor**. After encryption, it invokes the
    **rotateKeyProcessor**.

The process is as follows:

1. We first check whether the key has been rotated.
2. If the key rotation fails, an email is sent to the recipients listed under
   **keyRotationFailed**.
3. If the key rotation is successful, we then verify whether we can decrypt the
   previously encrypted data using the new key.
4. If decryption fails, an email is sent to the recipients under
   **keyRotationNotWorking**.

The **testKeyRotationProcessor** is always invoked whenever the key is rotated,
whether manually or automatically.

### **File Encryption Functionality:**

1. **bunnyConfig (/backend/api/config/bunnyConfig) :** This configuration sets
   up an Axios instance for interacting with BunnyCDN's storage service.The
   bunnyConfig exports a pre-configured Axios instance that is used to make
   requests to BunnyCDN's storage API. It utilizes environment variables for
   authentication and the specified storage zone.
2. **fileApProcessor (/backend/api/processors/file/fileApiProcessor):**
   - The fileApiProcessor takes three arguments: pathName, fileName, and
     options. The options parameter includes configuration settings for
     preprocessing the image. This processor compiles all options into a
     formData object, then calls the API at <https://webhook.rrfo.de> to
     retrieve the processed image as a stream.

3. **uploadFileProcessor**
   (**_/backend/api/processors/file/uploadFileProcessor_**):
4. This uploads a file **i**to Bunny Storage. It accepts a parameter named
   **"personal",** which determines whether the file should be encrypted or
   decrypted. This would take two more arguments which are “**filePath”** and
   **“fileName”**. filePath is the path of the file where the file is storing
   locally using **multer**
   - This processor first preprocessed the file using **fileApiProcessor.**
   - After that check if the file that we are uploading is marked as personal
     true or not if yes then i would encrypt this file and create temporary file
     with .enc extension and upload that file on bunny storage
   - After uploading file we are deleting the temporary file generating which
     were generated on local
   - To encrypt files we are using **encryptFileProcessor**.
5. **downloadFileProcessor**
   (**/backend/api/processors/file/downloadFileProcessor**):
   - This processor downloads a file from a given URL and saves it locally. URL
     would be an argument to this processor (**fileUrl**).
   - **File Name Extraction**: The function extracts the file name from the
     provided URL using path.basename().
   - **Target Directory**: It defines the target directory for saving the file,
     which is set to _frontend/public/components_ within the project directory.
   - **Directory Check:** The function checks if the target directory exists and
     creates it recursively if it does not.
   - **File Download**: It initiates a GET request to the provided URL,
     streaming the file data.
   - **Local Saving:** A writable stream is created to save the downloaded file
     as an encrypted file (with a .enc extension) in the target directory.
   - **Data Piping**: The response data is piped to the writable stream to save
     the file.

6. **encryptFileProcessor
   (_/backend/api/processors/file/encryptFileProcessor_)**:
   - This processor takes one argument that is **filePath.**
   - This function reads the contents of the specified file, converts the data
     to Base64 format, encrypts it using vault **encryptionDataProcessor**, and
     then saves the encrypted data to a new file with an \`**.enc**\` extension.
7. **decryptFileProcessor**
   (**/backend/api/processors/file/decryptFileProcessor**):
   - This processor takes one argument i.e **encryptedFilePath.**
   - This function reads the contents of an encrypted file, decrypts the data,
     and writes the decrypted content to a new file. The original encrypted file
     is deleted upon successful decryption.
8. **deleteFileProcessor**
   (**/backend/api/processors/file/deleteFileProcessors**) :
   - This processor would take the name of the file “**fileName**” and simply
     delete that file from bunny storage.

## **How It Works:**

1. **Initialized Vault:**
   1. Initially, our vault is not set up. To initialize it, we need to use the
      vault operator init command in vault CLI, which generates unseal keys and
      a root token.
   2. It is important to store the unseal keys in a secure location, as they are
      necessary to unseal the vault. The root token should be stored in the .env
      file under the **VAULT_ROOT_TOKEN** variable.
2. **Enable Transit Engine:**
   1. Initialize the Transit Engine at a specific path (e.g., transit/).
   2. In **initVault** _(**/backend/api/config/vaultConfig**)_, check the Vault
      status. If Vault is initialized and unsealed, call **createKEKProcessor**.
   3. In **createKEKProcessor**, enable the Transit Engine using
      **enableTransitEngineProcessor**.
3. **Unseal Vault:**
   1. Vault starts in a sealed state and must be unsealed using the CLI command:
      1. vault operator unseal \<unseal-key\>
   2. We will use **github actions** to make this unsealing process automatic.
      1. We have to add all vault unseal keys in github secrets (mentioned in
         environment variable section)
      2. Create actions which automatically unseal vault when docker service of
         vault restarts
      3. We have created github action file **vault-unseal.yml** file in
         **.github/workflows** and script to unseal vault **unsealVault.js**
         inside **/shared/scripts/**
   3. We have two databases: vault.db and raft.db of vault. Whenever we perform
      operations related to the vault, such as encryption, decryption, or
      unsealing, these databases are updated automatically. It is crucial not to
      modify these databases directly, as they store important information
      regarding encryption and decryption keys. Losing access to these databases
      could result in significant data loss.

4. **Create and Manage Keys:**
   1. **Create Key:**
      1. Define a new encryption key. In the **initVault** function within
         **/backend/api/config/_vaultConfig_**, we first retrieve the key
         specified in the .env file under the name **ENCRYPTION_KEY**.
      2. Now Inside **createKEKProcessor** we Check if the key already exists
         using **checkKeyExistsProcessor**. If not then we create a new key
         using **createKEKProcessor** and enable key derivation using
         **enableKeyDerivationProcessor** Which is required to create a new key
         using base key.
      3. We have to specify the Key name in shared .env under the variable
         **ENCRYPTION_KEY**
   2. **Rotate Key:**
      1. Generate a new key version while retaining the old one.
      2. Key rotation occurs automatically every month at midnight, as specified
         in the documentation.
      3. To specify the execution time for our cyclic job, we will define the
         pattern in the **KEK_ROTATION_PATTERN** variable within the .env file
         in backend.
      4. A worker named "rotation" is created within the initBullMQInstance
         function in **/backend/api/config/bullMQConfig**. This worker is
         configured with a cyclic job that checks the **IS_KEK_ROTATION_ON**
         environment variable. If enabled, the rotation process is initiated.
      5. The **keyRotationWorker** in
         **/backend/api/workers/keyRotationWorkers** utilizes the
         **KeyRotationService**. This service employs the
         **testingKeyRotationProcessor** to execute the key rotation
      6. **testingKeyRotationProcessor** further calls the
         **rotateKeyProcessor**
      7. The **rotateKeyProcessor** interacts with the Vault endpoint
         (**transit/keys/keyName/rotate**) to initiate the key rotation process.

5. **Encrypt Data:**
   1. Clients send plaintext data to the Transit Engine. To ensure data
      security, we've implemented a custom plugin named “applyEncryption” that
      encrypts fields marked as "personal" and hashes those marked as "secret"
      within our user schema.
   2. The userSchema defines fields such as email and password. The personal and
      secret tags indicate whether the field should be encrypted or hashed,
      respectively.
   3. For example, the email field is marked as personal: true, meaning it will
      be encrypted. However, the password field is marked as secret: true,
      indicating that it will be hashed
   4. If a field's type is not String and you want to encrypt it using the
      personal tag, you must modify its type to Schema.Types.Mixed and include
      an additional meta tag specifying the original type (e.g., originalType:
      'Number').
      1. Snippet :

      ```
         email: {

            type: String,

            personal: true,

         },

         password: {

            type: String,

            secret: true,

         },

         active: {

            type: Schema.Types.Mixed,

            personal: true,

            meta: {

            originalType: 'Number' // original data type

            }

         },
      ```

   5. Data encryption is handled by encryptDataProcessor in the pre-save
      middleware which is configured in the applyEncryption plugin.
   6. Working :-
      1. **Encryption Process**: We encrypt all fields using the Transit Engine
         and create a new \_ct field to store the encrypted data in a buffer.
         This \_ct field will automatically be added to our schema in the
         pre-save hook, eliminating the need for manual inclusion.
      2. **Hashing for Querying**: To facilitate querying, we hash all fields
         and store the corresponding hashes. This is crucial because the
         encryption algorithm we are using (AES-256-GCM96) generates different
         ciphertexts for the same input each time.
      3. **Consistent Output with MD5**: To address the variability in
         encryption output, we utilize the MD5 hashing package, which
         consistently produces the same output for identical inputs. Thus, when
         saving data, we first encrypt the fields and store them in the \_ct
         field as a buffer, and then hash the original fields to enable
         efficient querying.

6. **Decrypt Data:**
   1. Clients send ciphertext to the Transit Engine. The engine decrypts the
      data using the specified key and returns the plaintext. Data decryption is
      handled by the **decryptDataProcessor** in the post hooks.
   2. We have modified all relevant hooks: find, findOne, findById, updateOne,
      updateMany, and findOneAndUpdate. These modifications allow us to retrieve
      all data in decrypted form while still enabling queries on the encrypted
      fields
   3. **Working Process**: When a find query is executed, we first hash the
      query in the pre-hook to match it with the corresponding hash stored in
      the database. This allows us to perform queries on the database
      effectively. In the post-hook, we extract the buffer from the \_ct fields,
      decrypt all the data, and then set it to the corresponding fields.
      Finally, we remove the \_ct fields from the output.

7. **Key Management:**
   1. **Key Versioning**: Supports multiple versions of a key for easy rotation.
   2. **Key Metadata**: Allows retrieval of key information, including creation
      time and version details.
   3. **Key Deletion**: In the vault, there is no feature to delete a specific
      key version; however, you can delete an entire key. This requires the
      configuration of a vault policy to enable the deletion process.
      **deleteKeyProcessor** is created for the deletion of key

8. **Steps To Run Blueprint Function From Blueprint Application (Manual):**
   1. **Check Out the Feature Branch**:
      1. Navigate to the **`blueprint_application`** directory.
      2. Enter the **`blueprint`** directory.
      3. Check out the branch **`feat/vault-setup-new`.**
   2. **Build and Run the Docker Container**:
      1. In the **`blueprint_application`** directory, run the following command
         to build and start the Docker container
      2. **docker-compose \-f docker-compose.dev.yml up \--build**
   3. **Access the Vault Container:**
      1. Open Docker and locate the container named
         **`blueprint-application-dev-container-vault`**.
      2. Check if your Vault is initialized.
      3. Run **vault status** To check the status of vault.
   4. **Initialize the Vault (if not already initialized):**
      1. If the Vault is not initialized, use the following command to
         initialize it: **vault operator init \-key-shares=3 \-key-threshold=2**
      2. This command will generate three unseal keys and one root token.
      3. Note down these keys and root_token safely somewhere. This is one time
         process
      4. You can adjust the number of key shares and the key threshold based on
         your security requirements.
      5. This process will also take place inside **vault_container**
   5. **Configure the Root Token**:
      1. Take note of the root token provided during initialization.
      2. Add this root token to the `docker-compose.dev.yml` file as an
         environment variable under the backend container section.
   6. **Unseal the Vault (if already initialized)**:
      1. If the Vault is already initialized, you will need to unseal it using
         the following command, replacing `<unseal-key>` with one of the unseal
         keys you obtained: **vault operator unseal \<unseal-key\>**
      2. You will need to provide the threshold number of unseal keys (2 in this
         case) to successfully unseal the Vault.
      3. This process will also take place inside **vault_container**
   7. **Restart the Backend Container:**
      1. After initializing or unsealing the Vault, restart your backend
         container in Docker.
9. **Automatic Unsealing of Vault:**
   1. **Check Out the Feature Branch**:
      1. Navigate to the **`blueprint_application`** directory.
      2. Enter the **`blueprint`** directory.
      3. Check out the branch **`feat/vault-setup-new`.**
   2. **Build and Run the Docker Container**:
      1. In the **`blueprint_application`** directory, run the following command
         to build and start the Docker container
      2. **docker-compose \-f docker-compose.dev.yml up \--build**
   3. **Add unseal-keys.json file.**
      1. Please add the unseal-keys.json file to the root directory of the
         **blueprint_application**. The format of the unseal-keys.json file
         should be as follows:
      2. Format of the unseal-keys.json file should be:
         - `{ "keys": \[ "unsealKey1", "unsealKey2" \] }`
      3. Replace your unseal keys with unsealKey1 and unsealKey2.

## **Sealing and Unsealing Flow:**

- **Sealing:**
  - Command: vault operator seal
  - Process: When Vault is sealed, all secrets, including those managed by the
    Transit Engine, are encrypted with data encryption keys (DEKs), which are
    themselves encrypted with the master key. The Transit Engine cannot perform
    encryption or decryption operations while Vault is sealed.
- **Unsealing:**
  - Command: vault operator unseal \<unseal-key\>
  - Process: A quorum of unseal keys is required to reconstruct the master key,
    allowing Vault to decrypt the DEKs. This enables the Transit Engine to
    perform encryption and decryption operations as requested by clients.
- We will make this whole process of unsealing vault automatic using github
  actions

## **Technical Details:**

- **Encryption Algorithm:**
  - Uses **AES-256-GCM96** for data encryption.
- **Requests and Responses:**
  - **Encrypt Request**: Contains plaintext data. The **encryptDataProcessor**
    is used to encrypt this data.
  - **Encrypt Response**: Includes the encrypted data along with the key
    identifier.
  - **Decrypt Request**: Contains ciphertext and the key identifier. The
    **decryptDataProcessor** is used to decrypt the ciphertext.
  - **Decrypt Response**: Contains the decrypted data (plaintext).
- **Shamir's Secret Sharing:**
  - The master key/root key (KEK) is divided into multiple shares using Shamir's
    Secret Sharing algorithm. For example, if the master key is split into 5
    shares with a threshold of 3, at least 3 shares are needed to reconstruct
    the master key. This ensures that no single individual has access to the
    full master key, enhancing security.

## **Testing:**

- **Manual Key Rotating Processor:**
  - The **/api/keyRotation** endpoint has been created for manual key rotation
    in the backend. A **keyRotationController** has been established, which
    calls the **manualKeyRotationService**, ultimately invoking the
    **testKeyRotationProcessor**.
  - The user role required for this operation is "Key Rotator." Additionally,
    the user must send an extra secret in the headers, specifically in the
    **x-reencryption-token**, to provide an additional layer of security.

- **Testprocessor sending email :**
- Verify that data can be decrypted successfully with the new key. This check is
  performed by **testingKeyRotationProcessor** within the key rotation service.
- If the encrypted data cannot be decrypted after key rotation, an email
  notification is sent using **ticketFailedKeyRotationScheduler**.

- **Handling Key Rotation Failures:**
  - When key rotation fails, an email notification is sent to relevant parties
    using the **testingKeyRotationProcessor**
  - The recipients are specified in the .**env** file under the
    **IcM_RECIPIENTS** variable in the backend.
  - The **testingKeyRotationProcessor** then calls
    **ticketFailedKeyRotationScheduler**, which adds a job to the BullMQ queue
    named **ticketKeyRotationFailed**. This job is already set up in the workers
    located at **/backend/api/workers**, where the
    **ticketRotationFailedService** invokes the
    **ticketKeyRotationFailedEmailProcessor**. This processor sends emails to
    all recipients listed in the .env file.
  - The **ticketKeyRotationFailedEmailProcessor** requires two arguments: the
    HTML template and the subject of the email. These arguments are provided by
    the **ticketFailedKeyRotationScheduler**. A basic template named
    **keyRotationFailed** has been created and is located at
    **/processors/email/templates/emails/keyRotationFailed.html.**

- **Re-encryption processor (/backend/processor/reencryption):**
  - We have created a route, **/api/reEncryption**, in the backend that triggers
    the **reEncryptionController**. This controller initiates the
    **reEncryptionService**, which subsequently calls the
    **reEncryptProcessor**. The processor is responsible for re-encrypting data
    that was previously encrypted with the specified key version found in the
    payload, using the latest key version
  - The user role required for this operation is "Key Rotator." Additionally,
    the user must include an extra secret in the headers, specifically in the
    **x-reencryption-token**, to provide an additional layer of security.
  - The **reEncryptionService** calls the **loadModels** function, which loads
    all schemas located in **/backend/api/models** and passes them to the
    **reEncryptProcessor**.
  - Inside **reEncryptProcessor** we have **reEncryptDataProcessor**, two
    arguments are taken: **models** and **keyVersion**. We then loop through all
    the schemas, iterating through each document and its fields. If any field
    value is encrypted with the key version specified in the payload, we
    re-encrypt the entire document using the latest key.
  - We utilize Mongoose transactions for this operation to ensure that if any
    part of the process fails, the entire re-encryption operation is aborted.
- key version metadata. This feature is automatically handled by the vault
  itself.

## **How to migrate existing mongoose model to support encryption:**

- Navigate to the schema you want to modify and add **`applyEncryption`** from
  the **`backend/plugin/applyEncryption`**
- You can choose to either encrypt a field or hash it. To encrypt a particular
  field, set the **`personal`** attribute to **`true`**. To hash a field, set
  the **`secret`** attribute to **`true`**.
- Example: When type of field is **string**

  ```
        email: {
           type: String,
           personal: true,
        },
        password: {
           type: String,
           secret: true,
        },
  ```

- Example: When type of the field is not **string.**

  ```
     active: {
        type: Schema.Types.Mixed,
        personal: true,
        meta: {
           originalType: EncryptionOriginalTypesEnum.NUMBER // original data type
        }
     }
  ```

- When the field type is other than String, use **`Schema.Types.Mixed`**
  `as type` and specify the original type within the **`meta`** attribute. The
  types are defined using **`EncryptionOriginalTypesEnum`** from
  **`/shared/interfaces/encryptionInterface.ts`.**
- By default all the vault would come in decrypted form but If in any case we
  want the document to be in encrypted form then we can pass additional option
  i.e **`decrypt=false`**.

Example:

- `User.findOne({},{},{decrypt=false})`
- `Ticket.findOne().populate({path: ‘user’, options: {decrypt \= false}})`

## **Archived Functionality:**

- **Horizontal Testing**: Multiple Docker replicas are created, and an Nginx
  container is set up to facilitate testing.
- **Deleting Old Keys**: Processors are configured to handle the deletion of
  keys, along with a schema that keeps track of key versions.

## **Environment Variables:**

- **Backend `.env` file:**
  - **KEK_ROTATION_PATTERN**: Specifies the key rotation schedule.
  - **IS_KEY_ROTATION_ON**: Indicates whether key rotation is enabled.
  - **IcM_RECIPIENTS**: A comma-separated list of emails to notify if key
    rotation fails.
  - **RE_ENCRYPTION_SECRET**: Used to generate the re-encryption authentication
    secret.
  - **ENCRYPTION_KEY**: The name of the data encryption key.
  - **BUNNY_ACCESS_KEY** \= This the password key from bunny storage
  - **STORAGE_ZONE_NAME** \= This is the name of storage zone
  - **BUNNY_STORAGE_URL** \= Url where file would be uploaded
  - **KEK_ROTATION_USER_ROLE** \= role of key rotator and re-encrypter

<br/>

- **Shared .env file:**
  - **VAULT_ADDR**: The endpoint for the Vault configuration.
  - **VAULT_ROOT_TOKEN**: The root token for Vault, generated during
    initialization. This token can be used for accessing the Vault UI.
  - **VAULT_SECRET_THRESHOLD:** Threshold number of keys that needs to unseal
    the vault.
  - **VAULT_SECRET_SHARES:** Total Number keys that would be generated on
    initialization of the vault.

<br/>

- **GitHub Secrets:**
  - **VAULT_UNSEAL_KEY1**: The first unseal key required to unseal the Vault.
  - **VAULT_UNSEAL_KEY2**: The second unseal key required to unseal the Vault
