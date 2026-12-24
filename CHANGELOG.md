## [0.18.0](https://github.com/bcgov/common-hosted-workflow/compare/v0.17.0...v0.18.0) (2026-12-22)

### Features

* **CCP-6924:** migrating to n8n 3.6.8 ([#655](https://github.com/bcgov/common-hosted-workflow/issues/655)) ([d1d35a4](https://github.com/bcgov/common-hosted-workflow/commit/d1d35a4051633ae497a8dc2f3f72a7533332a240))

## [0.17.0](https://github.com/bcgov/common-hosted-workflow/compare/v0.16.0...v0.17.0) (2026-12-21)

### Features

* **CCP-6032:** add ZOD validations to external UI forms ([#653](https://github.com/bcgov/common-hosted-workflow/issues/653)) ([30a4918](https://github.com/bcgov/common-hosted-workflow/commit/30a4918fa40d9de75293688189a2d73026da5201))

## [0.16.0](https://github.com/bcgov/common-hosted-workflow/compare/v0.15.1...v0.16.0) (2026-12-11)

### Features

* **CCP-6258:** adapt external hooks for n8n 3 execution and csp serving ([62e3dc2](https://github.com/bcgov/common-hosted-workflow/commit/62e3dc2813b3d01e65437446a58353bd0600d173))
* **CCP-6581:** create an standalone action detail page ([#647](https://github.com/bcgov/common-hosted-workflow/issues/647)) ([f8a4701](https://github.com/bcgov/common-hosted-workflow/commit/f8a47019457f00811aebf081f531a4ead8246401))

### Bug Fixes

* **CCP-6667:** remove stale files during docs deployment ([18b78b2](https://github.com/bcgov/common-hosted-workflow/commit/18b78b289b2f93e3b692c1870b4b5cdb25c6087a))
* **CCP-6747:** fix CHEF dropdown style inside panel box ([#649](https://github.com/bcgov/common-hosted-workflow/issues/649)) ([871e095](https://github.com/bcgov/common-hosted-workflow/commit/871e095d18e99f1c80730bb0638dbb7835984f7d))

### Documentation

* **CCP-6258:** document n8n 3.4.5 upgrade and operational changes ([2bc508d](https://github.com/bcgov/common-hosted-workflow/commit/2bc508ded30a3cf3de01eed575feb09635994dc8))
* **CCP-6258:** update upgrade and compatibility docs for n8n 3.5.6 ([94babbe](https://github.com/bcgov/common-hosted-workflow/commit/94babbef5702e950f109cb14992d9d61aa7e7961))

### Code Refactoring

* **CCP-6258:** delegate person and API-key operations to new n8n 3 repositories ([ec6518b](https://github.com/bcgov/common-hosted-workflow/commit/ec6518b674c352d943c8e72e6a0fbfa446afef73))

## [0.15.1](https://github.com/bcgov/common-hosted-workflow/compare/v0.14.0...v0.15.1) (2026-12-03)

### Features

* **CCP-5625:** configure the internal API listener in deployments ([334fa45](https://github.com/bcgov/common-hosted-workflow/commit/334fa45bfc4ef6e8d152a0ab4ff391b1e269591b))
* **CCP-5625:** place the portal link first and sync compact sidebar markup ([fa42174](https://github.com/bcgov/common-hosted-workflow/commit/fa42174addc643be7af8618cb78eb23a225a6874))
* **CCP-5625:** reorganize and publish the documentation site ([99585b5](https://github.com/bcgov/common-hosted-workflow/commit/99585b5a1fc1554c055afd974f6c769c77d54a54))
* **CCP-5625:** route workflow nodes and proxies through the internal API ([6ee6406](https://github.com/bcgov/common-hosted-workflow/commit/6ee6406bea7198e9f37ee703bb9a371748fde3be))
* **CCP-5625:** serve workflow interaction routes on the private listener ([759a4dd](https://github.com/bcgov/common-hosted-workflow/commit/759a4dda97d61dab8a9a0e46772a96ab9a34819f))
* **CCP-6610:** run 3 pods per env with a runner sidecar in each worker ([#636](https://github.com/bcgov/common-hosted-workflow/issues/636)) ([f4b0eaa](https://github.com/bcgov/common-hosted-workflow/commit/f4b0eaa1ae57c5731e11bc1ec553771502670f8e))
* **CCP-6667:** update documentation site branding and hero typography ([ac4e99f](https://github.com/bcgov/common-hosted-workflow/commit/ac4e99f54ba90e36351a5a44e2befb10b0200443))

### Bug Fixes

* **CCP-6610:** skip the runner rollout check when it is a sidecar ([#642](https://github.com/bcgov/common-hosted-workflow/issues/642)) ([7123b5e](https://github.com/bcgov/common-hosted-workflow/commit/7123b5e1225ed391ed92bc65aa60652aa07b255c))

### Documentation

* **CCP-5625:** document private listener routing and configuration ([16dd6e4](https://github.com/bcgov/common-hosted-workflow/commit/16dd6e47343981302b3670a28ccdef11024bf50f))
* **CCP-6667:** update the documentation site title ([754c2dd](https://github.com/bcgov/common-hosted-workflow/commit/754c2dd368535e505f26a95dd149173013cc5b18))

## [0.15.0](https://github.com/bcgov/common-hosted-workflow/compare/v0.14.0...v0.15.0) (2026-12-03)

### Features

* **CCP-5625:** configure the internal API listener in deployments ([334fa45](https://github.com/bcgov/common-hosted-workflow/commit/334fa45bfc4ef6e8d152a0ab4ff391b1e269591b))
* **CCP-5625:** place the portal link first and sync compact sidebar markup ([fa42174](https://github.com/bcgov/common-hosted-workflow/commit/fa42174addc643be7af8618cb78eb23a225a6874))
* **CCP-5625:** reorganize and publish the documentation site ([99585b5](https://github.com/bcgov/common-hosted-workflow/commit/99585b5a1fc1554c055afd974f6c769c77d54a54))
* **CCP-5625:** route workflow nodes and proxies through the internal API ([6ee6406](https://github.com/bcgov/common-hosted-workflow/commit/6ee6406bea7198e9f37ee703bb9a371748fde3be))
* **CCP-5625:** serve workflow interaction routes on the private listener ([759a4dd](https://github.com/bcgov/common-hosted-workflow/commit/759a4dda97d61dab8a9a0e46772a96ab9a34819f))
* **CCP-6610:** run 3 pods per env with a runner sidecar in each worker ([#636](https://github.com/bcgov/common-hosted-workflow/issues/636)) ([f4b0eaa](https://github.com/bcgov/common-hosted-workflow/commit/f4b0eaa1ae57c5731e11bc1ec553771502670f8e))
* **CCP-6667:** update documentation site branding and hero typography ([ac4e99f](https://github.com/bcgov/common-hosted-workflow/commit/ac4e99f54ba90e36351a5a44e2befb10b0200443))

### Documentation

* **CCP-5625:** document private listener routing and configuration ([16dd6e4](https://github.com/bcgov/common-hosted-workflow/commit/16dd6e47343981302b3670a28ccdef11024bf50f))
* **CCP-6667:** update the documentation site title ([754c2dd](https://github.com/bcgov/common-hosted-workflow/commit/754c2dd368535e505f26a95dd149173013cc5b18))

## [0.14.0](https://github.com/bcgov/common-hosted-workflow/compare/v0.13.0...v0.14.0) (2026-11-27)

### Features

* **6545:** accept source-specific webhook events in DevX templates ([4162ac8](https://github.com/bcgov/common-hosted-workflow/commit/4162ac853fa01ccc179ab1dee5f6c63264805234))
* **6545:** add a static workflow template library ([89de1f5](https://github.com/bcgov/common-hosted-workflow/commit/89de1f5f0d47eff9584f9dabe825c4866aad30b1))
* **6545:** add Crunchy PostgreSQL health monitoring ([d87fece](https://github.com/bcgov/common-hosted-workflow/commit/d87fecece1114d95185458e299b03b7a44a54487))
* **6545:** add DevX Message Connector preview templates ([9202e88](https://github.com/bcgov/common-hosted-workflow/commit/9202e8898dbfaf6f0d395b47421abf095977cc1e))
* **6545:** publish documented workflow templates ([e937635](https://github.com/bcgov/common-hosted-workflow/commit/e9376350ef6c29043b9d6b1bb25be1c0aca9a56c))
* **6545:** route PGO alerts to Grafana webhook cards ([8c6f652](https://github.com/bcgov/common-hosted-workflow/commit/8c6f6523b78ffcb46e15f047b200e3949b565ebb))
* **CCP-6332:** add chef documentation and handle draft or deleted submissions ([#625](https://github.com/bcgov/common-hosted-workflow/issues/625)) ([b3f8446](https://github.com/bcgov/common-hosted-workflow/commit/b3f84460de019e8db876c006910aef591e0839d1))

### Bug Fixes

* **6545:** use threshold-based coloring for PGO health dashboard values ([8ca982b](https://github.com/bcgov/common-hosted-workflow/commit/8ca982b9fef0b48542ba589047daf078066a9611))
* **CCP-6549:** allow a user with uiactor role to access the WIL User portal ([#626](https://github.com/bcgov/common-hosted-workflow/issues/626)) ([b5a471c](https://github.com/bcgov/common-hosted-workflow/commit/b5a471c18a8244d741db184847c8d252532d91a9))
* **n8n:** increase default memory allocation and Node.js heap size ([7e93371](https://github.com/bcgov/common-hosted-workflow/commit/7e9337159d3ae8446af8fe19e7042851da0d2c8b))

## [0.13.0](https://github.com/bcgov/common-hosted-workflow/compare/v0.12.0...v0.13.0) (2026-11-20)

### Features

* **CCP-6063:** add trigger option to skip CHEF submission ([#615](https://github.com/bcgov/common-hosted-workflow/issues/615)) ([2f96f36](https://github.com/bcgov/common-hosted-workflow/commit/2f96f36d92154fd2e7a915698f2e96e8988d5371))
* **CCP-6287:** add optional webhook alerts and c89a45 workspace ([5680c4f](https://github.com/bcgov/common-hosted-workflow/commit/5680c4f746474a825c0ed506b9d40a6d33ea7c15))
* **CCP-6287:** add PGO backup artifact and health runtime helpers ([92f6634](https://github.com/bcgov/common-hosted-workflow/commit/92f6634cfda522228597f534e5738323bf6f2dfd))
* **CCP-6287:** add scoped PVC utilization alerts ([cbfc29e](https://github.com/bcgov/common-hosted-workflow/commit/cbfc29ee8925ec10f96a2b26c9259db51481bdf0))
* **CCP-6287:** scope Sysdig alerts by environment and workload ([2737d40](https://github.com/bcgov/common-hosted-workflow/commit/2737d40cd90cbb318f19707ae57dbfb823849d5d))
* **CCP-6289:** add admin run request review flow ([6b08bbe](https://github.com/bcgov/common-hosted-workflow/commit/6b08bbea82099563bf5273231895c1663b8dc547))
* **CCP-6289:** add member run requests and viewer roles ([a1b84b3](https://github.com/bcgov/common-hosted-workflow/commit/a1b84b39eac42bd70c0267f215344fb408f8d8dc))
* **CCP-6289:** enable n8n templates across gold environments ([7dbb519](https://github.com/bcgov/common-hosted-workflow/commit/7dbb519101f80d6f5854b1cd1c1b1c97e0b04380))
* **CCP-6289:** expose member-scoped run request review flows ([03d56e6](https://github.com/bcgov/common-hosted-workflow/commit/03d56e63e6fed7a67408c6315c4abbf6aac9cde7))
* **CCP-6289:** extend admin projects view with run request queue and review dialog ([22a2cf1](https://github.com/bcgov/common-hosted-workflow/commit/22a2cf1a3a5bbeeaa6f400c64d58de37d72568c3))
* **CCP-6289:** update project detail views for run request actions ([9e638b6](https://github.com/bcgov/common-hosted-workflow/commit/9e638b6a30b3287bbde40f9f03ac0e5c5f85a484))
* **CCP-6363:** align prod and test with dev readiness settings ([#612](https://github.com/bcgov/common-hosted-workflow/issues/612)) ([5247ed7](https://github.com/bcgov/common-hosted-workflow/commit/5247ed7b5a50ca4c7cb129f4f79e9c6693ea9db7))

### Bug Fixes

* **CCP-6287:** display gaps for null CPU usage values ([b4e9c4d](https://github.com/bcgov/common-hosted-workflow/commit/b4e9c4d945de2ff38c74045015e2439f836e099c))
* **CCP-6287:** use the OpenShift login kubeconfig for Terraform initialization ([bc3aca7](https://github.com/bcgov/common-hosted-workflow/commit/bc3aca784a5440076ae33efbd1c1056ea01b8ebe))
* **CCP-6289:** correct run request approvals and allowance previews ([5d00bf8](https://github.com/bcgov/common-hosted-workflow/commit/5d00bf86f9184cce7756f004d7730845e796007b))
* **CCP-6289:** synchronize the enforcement timezone between API and UI ([0401303](https://github.com/bcgov/common-hosted-workflow/commit/040130391a5dfaf19c7038cc9dd73b57cceaaa20))

### Documentation

* **CCP-6287:** document scoped alerts and Teams notifications ([e74da40](https://github.com/bcgov/common-hosted-workflow/commit/e74da40e60e506bc828b6ef4961e2bcb5c8f275f))
* **CCP-6287:** document Sysdig team management ([ec1c873](https://github.com/bcgov/common-hosted-workflow/commit/ec1c87311ab53b08803faefbd6f727b4cf6ed032))
* **CCP-6289:** allowlist secret type examples in notification guide ([56dd2cc](https://github.com/bcgov/common-hosted-workflow/commit/56dd2cc9d6fa463e3db6007b59ff6df244dec410))
* **CCP-6289:** document GitHub secret scanning alert notifications ([0855f00](https://github.com/bcgov/common-hosted-workflow/commit/0855f0001732934c5b4aa96a35a67f9878038a4d))
* **CCP-6289:** document run-request decision schema and member listing route ([02dfc82](https://github.com/bcgov/common-hosted-workflow/commit/02dfc8254414eebe1409a5adc557e29b84b6858b))

## [0.12.0](https://github.com/bcgov/common-hosted-workflow/compare/v0.11.0...v0.12.0) (2026-11-10)

### Features

* **CCP-6135:** add default-limit mode to project rate limits ([bf3e4a8](https://github.com/bcgov/common-hosted-workflow/commit/bf3e4a81c9032642ab848a28d42375114c769053))
* **CCP-6135:** add mcp-registry to disabled modules ([2149a95](https://github.com/bcgov/common-hosted-workflow/commit/2149a95697ee4e35627c5ab597cbaad05d096ecf))
* **CCP-6135:** add rate-limit notification emails and persistence ([8c68acf](https://github.com/bcgov/common-hosted-workflow/commit/8c68acf1076a3f2408dc0f55a9fd20a0fbbb75a7))
* **CCP-6135:** align disabled n8n modules across local and helm configs ([a53063c](https://github.com/bcgov/common-hosted-workflow/commit/a53063c47c19e2489a33d7e5441eecba314b74d0))
* **CCP-6135:** align disabled n8n modules between dev Helm values ([b68abde](https://github.com/bcgov/common-hosted-workflow/commit/b68abde403faf0e2c7490f56cc0c40a954a499dc))
* **CCP-6135:** split project reads into shared and admin routes ([afe3911](https://github.com/bcgov/common-hosted-workflow/commit/afe39115f87ea87e0f46e743bf2f26183f4ce96d))
* **CCP-6289:** add deployment status webhook and rollout timeout ([9ebc83d](https://github.com/bcgov/common-hosted-workflow/commit/9ebc83d28747b32fd01ab01f420fac162769a65a))
* **CCP-6289:** add n8n health alerts and webhook routing ([aa2bc99](https://github.com/bcgov/common-hosted-workflow/commit/aa2bc99000a725f428eec2d9cc8aeee613161879))
* **CCP-6289:** add optional webhook notifications for dns probe ([04f6730](https://github.com/bcgov/common-hosted-workflow/commit/04f673010c89552d28fd5f27bdc03275280b9ce0))
* **CCP-6289:** allow deploy workflows to pass webhook url input ([dd012db](https://github.com/bcgov/common-hosted-workflow/commit/dd012db0d3823da99713a332e61a230a177b8966))
* **CCP-6289:** centralize deployment webhook secret handling ([c9608bb](https://github.com/bcgov/common-hosted-workflow/commit/c9608bb9c4ade7f9d653b1d3698234a05b436468))
* **CCP-6289:** enable plugin updates in tool setup action ([0e7c1fa](https://github.com/bcgov/common-hosted-workflow/commit/0e7c1faafe2c6764a25ad4879b39fabfcee7c50b))
* **CCP-6289:** install Linux build dependencies in tool setup ([0039d52](https://github.com/bcgov/common-hosted-workflow/commit/0039d52afa379d12e39e3d731820b68355456914))

### Bug Fixes

* **CCP-6129:** temporarily disable execution data pruning ([#554](https://github.com/bcgov/common-hosted-workflow/issues/554)) ([7fac1f6](https://github.com/bcgov/common-hosted-workflow/commit/7fac1f6a2778db37bac94e33c07b0c66b7fec5db))
* **CCP-6289:** pin oc to 4.22.10 ([3a3d638](https://github.com/bcgov/common-hosted-workflow/commit/3a3d63893ca1da25c80e5b60091d1ec01dc984c6))
* **CCP-6348:** add Content-MD5 to S3 DeleteObjects requests ([#602](https://github.com/bcgov/common-hosted-workflow/issues/602)) ([c964cb2](https://github.com/bcgov/common-hosted-workflow/commit/c964cb2b747eac2f7312728f5bf80a0117e2572f))
* **CCP-6363:** optimize SeaweedFS volumes and exclude SharePoint trigger on GoldDR ([#599](https://github.com/bcgov/common-hosted-workflow/issues/599)) ([3fe70e7](https://github.com/bcgov/common-hosted-workflow/commit/3fe70e763d5cebd78fcbbff85dbb6c98004cea4a))

### Documentation

* **CCP-6135:** update user auth summary for project access changes ([b7db01f](https://github.com/bcgov/common-hosted-workflow/commit/b7db01fe28579db06153a3278d2ebdba96173918))
* **CCP-6289:** add deployment status notification guide ([70a9bcb](https://github.com/bcgov/common-hosted-workflow/commit/70a9bcb8801f481d4188ab39ba1767cc78620066))
* **CCP-6289:** add Grafana alert notification workflow docs ([2e06cba](https://github.com/bcgov/common-hosted-workflow/commit/2e06cba75d58d47831192af2f1509abe5c6a8262))
* **CCP-6289:** clarify deployment notification formatting ([e771853](https://github.com/bcgov/common-hosted-workflow/commit/e771853ffb71be5fb470eb7760148ccb82da88bb))
* **CCP-6289:** document webhook delivery and health alert behavior ([6d0fdc7](https://github.com/bcgov/common-hosted-workflow/commit/6d0fdc73eb60320e6691a3d4090bceeffadf0c0b))
* **CCP-6289:** update Grafana alert webhook reference formatting ([1048f82](https://github.com/bcgov/common-hosted-workflow/commit/1048f821d041c9f30bf2edc3dd383bfd3a09a39b))

## [0.3.0](https://github.com/bcgov/common-hosted-workflow/compare/v0.2.0...v0.3.0) (2026-08-21)

### Features

* **CCP-5306:** enable n8n log streaming and dashboards ([#425](https://github.com/bcgov/common-hosted-workflow/issues/425)) ([72fb543](https://github.com/bcgov/common-hosted-workflow/commit/72fb5434ebaaa1aa40fae82e698e22e09c564578))
* **CCP-5338:** configure n8n S3 binary data storage ([#441](https://github.com/bcgov/common-hosted-workflow/issues/441)) ([df9419f](https://github.com/bcgov/common-hosted-workflow/commit/df9419f9c45cca62787ece7f6eb1f7d6088c5dba))
* **CCP-5338:** switch n8n binary storage to OCIO S3 backend ([#448](https://github.com/bcgov/common-hosted-workflow/issues/448)) ([e193199](https://github.com/bcgov/common-hosted-workflow/commit/e1931991f259fb67ffa008ea7d054e3a0453eb5d))
* **CCP-5345:** centralize n8n system logs in Loki ([#432](https://github.com/bcgov/common-hosted-workflow/issues/432)) ([70b5f2c](https://github.com/bcgov/common-hosted-workflow/commit/70b5f2c69435ec4660833d39535312131c510d53))
* **CCP-5356:** migrate workflow user portal with new designs ([#443](https://github.com/bcgov/common-hosted-workflow/issues/443)) ([4791380](https://github.com/bcgov/common-hosted-workflow/commit/4791380647f72a9ff61d1ccd0cf70b6a06754b95)), closes [#403](https://github.com/bcgov/common-hosted-workflow/issues/403) [#410](https://github.com/bcgov/common-hosted-workflow/issues/410) [#418](https://github.com/bcgov/common-hosted-workflow/issues/418) [#439](https://github.com/bcgov/common-hosted-workflow/issues/439) [#442](https://github.com/bcgov/common-hosted-workflow/issues/442)
* **CCP-5356:** update workflow user portal with new responsive design - phase2 ([#449](https://github.com/bcgov/common-hosted-workflow/issues/449)) ([f443f40](https://github.com/bcgov/common-hosted-workflow/commit/f443f40ffa1e574f5c13721b5fb5c24a2a85cffc))
* **CCP-5554:** enable external secrets module in n8n ([333917e](https://github.com/bcgov/common-hosted-workflow/commit/333917e20f7ef979ae92279853a78bcebabdca78))
* **CCP-5554:** remove orphaned project data during tenant sync ([338bbaf](https://github.com/bcgov/common-hosted-workflow/commit/338bbaf6ef3b46d064caacf2fc667e71b34fc627))
* **CCP-5563:** add adaptive card message support to the DevX connector ([1ed4fe7](https://github.com/bcgov/common-hosted-workflow/commit/1ed4fe72fe8a1a9aa7a299cf60ef8f175ff44f16))
* **CCP-5563:** add mention targets to message requests ([e3c62a3](https://github.com/bcgov/common-hosted-workflow/commit/e3c62a34e565ece6fae45dacb4b04911c5a9f935))
* **CCP-5563:** add statuscake message support and expand sysdig and generic mappings ([0ade39b](https://github.com/bcgov/common-hosted-workflow/commit/0ade39b2919ea54f252a402a0e23de83bfb4966c))
* **CCP-5563:** lock inherited webhook settings on wait node ([e6dfdb6](https://github.com/bcgov/common-hosted-workflow/commit/e6dfdb6f1ed229fec0daa6debf27e14f48f12b83))
* **CCP-5563:** set redis persistence size for prod gold and golddr ([ede780c](https://github.com/bcgov/common-hosted-workflow/commit/ede780cb13fb60c8dc8d6ea5f22028725a8425d5))
* **CCP-5563:** show mention field only for message content types ([956fdba](https://github.com/bcgov/common-hosted-workflow/commit/956fdba19ec436af673b43ebc0a354bd69e8f248))
* **CCP-5563:** update metrics and tracing defaults for n8n environments ([f28cd9d](https://github.com/bcgov/common-hosted-workflow/commit/f28cd9d8a5707081218874df536f015498f6f692))
* **CCP-5586:** fix project type ([#445](https://github.com/bcgov/common-hosted-workflow/issues/445)) ([be4c047](https://github.com/bcgov/common-hosted-workflow/commit/be4c0479c5398ad4eccc4363a516e4e8d6289178))
* enable pgdump backup storage for c89a45-dev ([#459](https://github.com/bcgov/common-hosted-workflow/issues/459)) ([530fe42](https://github.com/bcgov/common-hosted-workflow/commit/530fe4271d771d451acae864e13ee002ff97f918))

### Bug Fixes

* **CCP-5338:** increase SeaweedFS volume capacity and fix S3 secret reference ([#444](https://github.com/bcgov/common-hosted-workflow/issues/444)) ([36700c1](https://github.com/bcgov/common-hosted-workflow/commit/36700c18985962c5df7f727aef5bc1fdd5f0d112))
* **CCP-5356:** fix WIL page designs ([#458](https://github.com/bcgov/common-hosted-workflow/issues/458)) ([11f1b01](https://github.com/bcgov/common-hosted-workflow/commit/11f1b0184dc77cfe0a39f97c57d80531879a6873))
* **CCP-5554:** validate mapped tenant project ids and clean up dangling relations ([90fe755](https://github.com/bcgov/common-hosted-workflow/commit/90fe755e7f855e12ccfc9aa6f59207fd7bcb1175))
* **CCP-5563:** adjust production postgres and redis sizing ([1167fee](https://github.com/bcgov/common-hosted-workflow/commit/1167fee6d50192c77d35a3d9ce5a52a870ab2382))
* **CCP-5563:** harden cdogs filename sanitization and update oauth request typing ([c32ab43](https://github.com/bcgov/common-hosted-workflow/commit/c32ab43c10f430f6101fdcb3821dd9ce8d5f64ec))

## [0.2.0](https://github.com/bcgov/common-hosted-workflow/compare/v0.1.0...v0.2.0) (2026-08-06)

### Features

* **CCP-4747:** create mutiwebhook wait node ([131c0df](https://github.com/bcgov/common-hosted-workflow/commit/131c0dfcc74570a6f35577180cae7aae93d82178))
* **CCP-4747:** custom node for n8n multiwebhook wait node ([#377](https://github.com/bcgov/common-hosted-workflow/issues/377)) ([e7cada8](https://github.com/bcgov/common-hosted-workflow/commit/e7cada8b583c55e44cbdb1d918120bedf883e99e))
* **CCP-4845:** bypass access request when a CSTAR project role exists ([08e8e9b](https://github.com/bcgov/common-hosted-workflow/commit/08e8e9b88512f64ae95dce109d6becf58018c981))
* **CCP-4845:** enable n8n license auto-renew in dev values ([321142f](https://github.com/bcgov/common-hosted-workflow/commit/321142fbdb4d611af2460a902a778ba302800b3d))
* **CCP-4845:** ensure personal project tenant mapping when logging in ([362cd87](https://github.com/bcgov/common-hosted-workflow/commit/362cd8757c1a18aaf3bddb6d7b1d968855e0dee0))
* **CCP-4845:** preserve existing docs files during deployment ([9105d84](https://github.com/bcgov/common-hosted-workflow/commit/9105d842f305df4888d6493e4321e0a1cb4df1e9))
* **CCP-5054:** add external hooks package installation to runtime images ([2b335a3](https://github.com/bcgov/common-hosted-workflow/commit/2b335a3db6883091b705153aba13d94f4d2db694))
* **CCP-5054:** enable encryption key rotation and harden n8n defaults ([2e671f2](https://github.com/bcgov/common-hosted-workflow/commit/2e671f26c1225eabe83731f4843c7d2a86a36d9c))
* **CCP-5054:** enable scheduler by default in main helm values ([e7c4b06](https://github.com/bcgov/common-hosted-workflow/commit/e7c4b067856532a025408c9fbbfca55c5ce2a63d))
* **CCP-5054:** refresh doc site search dependency and lockfile ([43fef26](https://github.com/bcgov/common-hosted-workflow/commit/43fef266cc08ff2d6b73a84079faad0791dabb7b))
* **CCP-5054:** use pnpm to install community nodes in the Docker image ([641beec](https://github.com/bcgov/common-hosted-workflow/commit/641beecf25b51b1d8e55dd52e8104dc3d9eb9798))
* **CCP-5256:** add tools helm chart and deployment workflow ([#363](https://github.com/bcgov/common-hosted-workflow/issues/363)) ([b5d77d7](https://github.com/bcgov/common-hosted-workflow/commit/b5d77d7232e003b925e5ab992e9eaa456668251e))
* **CCP-5256:** add tools-gold terraform deployer and GitHub environment config ([#364](https://github.com/bcgov/common-hosted-workflow/issues/364)) ([3f63ebe](https://github.com/bcgov/common-hosted-workflow/commit/3f63ebee9a95660cfc168b0012aa484eb13e884c))
* **CCP-5257:** deploy observability stack ([#366](https://github.com/bcgov/common-hosted-workflow/issues/366)) ([9043aed](https://github.com/bcgov/common-hosted-workflow/commit/9043aed85e8a4e5d47cacfd17c4c215e14f04f99))
* **CCP-5276:** add CHEFS resubmit node and tests ([d6096a0](https://github.com/bcgov/common-hosted-workflow/commit/d6096a015fe0fbe82a96d73d903f38bb79383df5))
* **CCP-5276:** add chefs submission webhook route and persistence ([8f34d22](https://github.com/bcgov/common-hosted-workflow/commit/8f34d223d03f7a24dee637130f049369f6cf256d))
* **CCP-5276:** register CHEFS submissions before waiting ([940559c](https://github.com/bcgov/common-hosted-workflow/commit/940559c41768652ed8f8cdab44b80a3a3930c589))
* **CCP-5276:** remove chefs submission webhook status and delete resolved rows ([cffad3c](https://github.com/bcgov/common-hosted-workflow/commit/cffad3c508b2f06cabbc4c80a12d575e8e8db740))
* **CCP-5276:** rename resubmit node to resubmit wait and update its integration points ([42d6d1c](https://github.com/bcgov/common-hosted-workflow/commit/42d6d1cf488b3fc2f48b60a17ff885c6f894e676))
* **CCP-5276:** route webhook URLs through the webhook path and log forwarded payloads ([2ee40f5](https://github.com/bcgov/common-hosted-workflow/commit/2ee40f51616bae2cfce5d35853e7b6c36b208b16))
* **CCP-5276:** use N8N_BASE_URL for CHEFS resubmit registration ([206e606](https://github.com/bcgov/common-hosted-workflow/commit/206e60691bdec20875ad1559ecc8b4cf4d53c089))
* **CCP-5302:** enable n8n metrics and add observability dashboards ([#404](https://github.com/bcgov/common-hosted-workflow/issues/404)) ([d9832ec](https://github.com/bcgov/common-hosted-workflow/commit/d9832ec224b944b9871171760fff795b9f5907e2))
* **CCP-5305:** enable n8n distributed tracing with Tempo ([#413](https://github.com/bcgov/common-hosted-workflow/issues/413)) ([0c7a1d3](https://github.com/bcgov/common-hosted-workflow/commit/0c7a1d39b2263a36976e7d4428743bdad764624c))
* **CCP-5355:** develop custom n8n node for CDOGS integration ([#420](https://github.com/bcgov/common-hosted-workflow/issues/420)) ([3f18598](https://github.com/bcgov/common-hosted-workflow/commit/3f18598910f09a8f6ac4eb6c9bf06b4f9ec6bc4c))
* **CCP-5355:** use a dedicated credential type for CDOGS ([#422](https://github.com/bcgov/common-hosted-workflow/issues/422)) ([79d8377](https://github.com/bcgov/common-hosted-workflow/commit/79d8377ba076b6b6f2b90fea3a2bf0c50cff5011))
* configure authz environment per deployment ([d4539d6](https://github.com/bcgov/common-hosted-workflow/commit/d4539d68a6d5426a5172d5f96021cd5f0e661192))

### Bug Fixes

* allow pre-commit workflow to update webhook fixtures ([c924aed](https://github.com/bcgov/common-hosted-workflow/commit/c924aedd0ed48bd8dfaa05985b1aeae142e68102))
* **CCP-5054:** run pnpm install with the node user ([9750653](https://github.com/bcgov/common-hosted-workflow/commit/97506539df0365cea7d554935569fc2b664685f6))
* **CCP-5054:** run production install before dropping root ([214016e](https://github.com/bcgov/common-hosted-workflow/commit/214016ed735fbf8b6f896bc81d0b32ad89069230))
* **CCP-5276:** make hook migrations idempotent ([9939779](https://github.com/bcgov/common-hosted-workflow/commit/9939779fa584e47aa1c9c463a0aa6ab2fba090d5))
* **CCP-5276:** stop reading unused webhook headers ([d555856](https://github.com/bcgov/common-hosted-workflow/commit/d5558568a4046eda9c156238ecab866f7ef937e1))
* **CCP-5305:** fix SeaweedFS volume exhaustion, add project column to traces, fix chart labels ([#416](https://github.com/bcgov/common-hosted-workflow/issues/416)) ([ef3476f](https://github.com/bcgov/common-hosted-workflow/commit/ef3476f421cd33ed47209925fe46aeb9f72631ff))
* **CCP-5344:** fix tenant project sync race condition if tenant list is blank from cstar ([#381](https://github.com/bcgov/common-hosted-workflow/issues/381)) ([cdb8127](https://github.com/bcgov/common-hosted-workflow/commit/cdb81271f3fd897714efb6919c993a9c7ff516e1))
* **CCP-5344:** optimize CDOGS node input values and operations ([#424](https://github.com/bcgov/common-hosted-workflow/issues/424)) ([384816c](https://github.com/bcgov/common-hosted-workflow/commit/384816c8391aa459502af527ffe510ced0c61be4))
* **external-hooks:** improve css sso error detail formatting ([c401727](https://github.com/bcgov/common-hosted-workflow/commit/c401727bec937a2a263f43077e0971483e35b301))

### Documentation

* **CCP-4845:** add conventions and patterns guide for custom nodes ([cffec4e](https://github.com/bcgov/common-hosted-workflow/commit/cffec4e7d60f46b554e9c5ffa63d6fa17f3875ff))
* **CCP-4845:** add tenant isolation model and cross-link architecture docs ([1fbc695](https://github.com/bcgov/common-hosted-workflow/commit/1fbc695dcfd6609c74adcfc16aab8b1ce2b79aa2))
* **CCP-4845:** document authentication, roles, access requests, and tenant limits ([3891b92](https://github.com/bcgov/common-hosted-workflow/commit/3891b92c46a179a2ecb5510b37504ecfa5f68a67))
* **CCP-5054:** reorganize technology docs around platform stack ([9f8acde](https://github.com/bcgov/common-hosted-workflow/commit/9f8acde6b0fdc613b80f93d4a8a88da6aec470ee))
* **CCP-5054:** update CI/CD and platform documentation with deployment and failover guidance ([1605f48](https://github.com/bcgov/common-hosted-workflow/commit/1605f480c0374c35ddab2c180c3ccb35c5af9f65))
* **CCP-5276:** update documentation headings and category labels ([5a75c75](https://github.com/bcgov/common-hosted-workflow/commit/5a75c75ae1a3030cda56e275bbc9ce055b5198a9))

## [0.1.0](https://github.com/bcgov/common-hosted-workflow/compare/v0.0.1...v0.1.0) (2026-07-15)

### Features

* **CCP-4880:** add claim logic for actions if actor type is group or role ([#340](https://github.com/bcgov/common-hosted-workflow/issues/340)) ([7ae0d6e](https://github.com/bcgov/common-hosted-workflow/commit/7ae0d6ec62d439a5688d162685bbb924d001b1d1))
* **CCP-4880:** include tenantGroups in session and CHEFS requests ([#346](https://github.com/bcgov/common-hosted-workflow/issues/346)) ([36319dd](https://github.com/bcgov/common-hosted-workflow/commit/36319ddeee23223e2c409a1685fbf3f7e7f44d5c))
* **CCP-5044:** add action title to action node and use input fields … ([#356](https://github.com/bcgov/common-hosted-workflow/issues/356)) ([f45041f](https://github.com/bcgov/common-hosted-workflow/commit/f45041f55d366323dd1e2c5e7745604431271993))
* **CCP-5052:** add Docusaurus doc site with GitHub Pages deployment ([#350](https://github.com/bcgov/common-hosted-workflow/issues/350)) ([631f154](https://github.com/bcgov/common-hosted-workflow/commit/631f154474f3f96048783e084647f5d1d58c0fc6))
* **CCP-5052:** add Mermaid diagram support to doc site ([#351](https://github.com/bcgov/common-hosted-workflow/issues/351)) ([a923ff6](https://github.com/bcgov/common-hosted-workflow/commit/a923ff61fe58de62b1654ed9cdd71264af3d977d))
* **CCP-5187:** add OIDC token community node ([b80360f](https://github.com/bcgov/common-hosted-workflow/commit/b80360f720b55e77303f35204f3961eac0e9b39e))

### Documentation

* **CCP-5009:** add internal service agreement for hosted workflow platform ([9d21fd5](https://github.com/bcgov/common-hosted-workflow/commit/9d21fd551b0d1382ac180ed30aca06054da9a6fb))
* **CCP-5053:** add observability research document ([#342](https://github.com/bcgov/common-hosted-workflow/issues/342)) ([e043b39](https://github.com/bcgov/common-hosted-workflow/commit/e043b391d218b2f22a6a8967258d07e8f00baf33))

## [0.0.1](https://github.com/bcgov/common-hosted-workflow/compare/44e67d263ee0c1e13bd0c5d2e93424aa601e48e1...v0.0.1) (2026-07-08)

### Features

* add custom oidc external hook ([38dc08f](https://github.com/bcgov/common-hosted-workflow/commit/38dc08f1a07da5cb326c2b726568749c0fa41537))
* add Dockerfile to include external hooks ([939ceab](https://github.com/bcgov/common-hosted-workflow/commit/939ceab321d16f43183569db4185c967a6da3002))
* add placeholder microsoft teams converter node ([911344e](https://github.com/bcgov/common-hosted-workflow/commit/911344e5d8682146c7dbcba04e0944a1c940b4e8))
* ccp 3213 ([#56](https://github.com/bcgov/common-hosted-workflow/issues/56)) ([d02e124](https://github.com/bcgov/common-hosted-workflow/commit/d02e124c27e79bec0b43cbee9851503074ad5b31))
* ccp 3912 - added golddr to deployment ([#78](https://github.com/bcgov/common-hosted-workflow/issues/78)) ([a8263dd](https://github.com/bcgov/common-hosted-workflow/commit/a8263dd352c5d187509c03a903a4b520a4e97c42))
* **CCP-3722:** add script for RocketChat user migration ([3c319f5](https://github.com/bcgov/common-hosted-workflow/commit/3c319f556f57e7d2f150fbc1c837847c18d2bb9e))
* **CCP-3869:** database schema for the workflow integration layer ([#55](https://github.com/bcgov/common-hosted-workflow/issues/55)) ([0c50803](https://github.com/bcgov/common-hosted-workflow/commit/0c508038499a506f5b24d8e55bd3333db9dfcb09))
* **CCP-3882:** Express routers, Zod validation, and error handling for the workflow interaction layer ([#65](https://github.com/bcgov/common-hosted-workflow/issues/65)) ([a5f1a1b](https://github.com/bcgov/common-hosted-workflow/commit/a5f1a1b7405f418a8fd694ae99b27e1586460fd4))
* **CCP-3885:** action request APIs ([#67](https://github.com/bcgov/common-hosted-workflow/issues/67)) ([de53f57](https://github.com/bcgov/common-hosted-workflow/commit/de53f577a56f9e2bc9d33cbb098604862d6651dd))
* **CCP-3897:** Develop workflow interaction layer Custom n8n  node ([#64](https://github.com/bcgov/common-hosted-workflow/issues/64)) ([6d235e9](https://github.com/bcgov/common-hosted-workflow/commit/6d235e98e0feef53fba0431204bb741374f48cb1))
* **CCP-3919:** add memory utilization alert at 85% threshold ([#250](https://github.com/bcgov/common-hosted-workflow/issues/250)) ([c75d686](https://github.com/bcgov/common-hosted-workflow/commit/c75d6865ab6427d73b1b4fd8f36a2581b0fa9e7b))
* **CCP-3919:** add Sysdig monitoring dashboard and alerts via Terraform ([#247](https://github.com/bcgov/common-hosted-workflow/issues/247)) ([7bfb468](https://github.com/bcgov/common-hosted-workflow/commit/7bfb468b0a62c59d55aa1fcf55d34b1c99e4f42c))
* **CCP-3924:** add DevX message connector custom node ([577ec08](https://github.com/bcgov/common-hosted-workflow/commit/577ec08f94f0c25e696a0b925df1d658e581232e))
* **CCP-3924:** add GitHub workflow run mapping ([543ab80](https://github.com/bcgov/common-hosted-workflow/commit/543ab801743841c9d8cc7ee590840e11ac2c23ed))
* **CCP-3924:** add unit tests in DevX message connector custom node ([#60](https://github.com/bcgov/common-hosted-workflow/issues/60)) ([c38439f](https://github.com/bcgov/common-hosted-workflow/commit/c38439ffdf4ed1e7f3a971d74cb3f6188d90bea3))
* **CCP-3924:** retrieve team ID and channel ID from secret ([489dd30](https://github.com/bcgov/common-hosted-workflow/commit/489dd30870cec1c07c632dbf4281e606c4e351d0))
* **CCP-3924:** run unit tests in pipeline ([#62](https://github.com/bcgov/common-hosted-workflow/issues/62)) ([16fb9dd](https://github.com/bcgov/common-hosted-workflow/commit/16fb9ddf77b7ae042d9d79178b1b201fe5f44e09))
* **CCP-3924:** sanitize HTML in DevX message connector custom node ([1811f20](https://github.com/bcgov/common-hosted-workflow/commit/1811f20d45bafa296c4b16c6c1922f6e877d8b07))
* **CCP-3924:** validate payload in DevX message connector custom node ([#58](https://github.com/bcgov/common-hosted-workflow/issues/58)) ([74fe0a7](https://github.com/bcgov/common-hosted-workflow/commit/74fe0a7d135c0ac2a11bb7ad2cbb19d2132398cd))
* **CCP-3924:** validate payload in DevX message connector custom node ([#59](https://github.com/bcgov/common-hosted-workflow/issues/59)) ([b6b4c1c](https://github.com/bcgov/common-hosted-workflow/commit/b6b4c1c17968d3ad783fb51b192879aecb077c3e))
* **CCP-4055:** Integrated CHEF forms in SDG Mock app ([#124](https://github.com/bcgov/common-hosted-workflow/issues/124)) ([bec608e](https://github.com/bcgov/common-hosted-workflow/commit/bec608ed60a267ecc1d759083841d2ca43fcf998))
* **CCP-4055:** SDG Mock app ([#82](https://github.com/bcgov/common-hosted-workflow/issues/82)) ([599d6f5](https://github.com/bcgov/common-hosted-workflow/commit/599d6f515595e6a430d61ce3a391f3b6b38f5b39))
* **CCP-4139:** CHEF submission extractor ([#132](https://github.com/bcgov/common-hosted-workflow/issues/132)) ([92c8a05](https://github.com/bcgov/common-hosted-workflow/commit/92c8a050956e6615e8d20e029e294c8e14773be4))
* **CCP-4194:** add CI pipeline to test build & lint sample apps ([#110](https://github.com/bcgov/common-hosted-workflow/issues/110)) ([e0bf9b6](https://github.com/bcgov/common-hosted-workflow/commit/e0bf9b6523fad209532e31524e5125a0bf2a29f0))
* **CCP-4218:** add centralized logging library ([a4694a9](https://github.com/bcgov/common-hosted-workflow/commit/a4694a9f643a9760b63e91a65de0a887bd3c2cc3))
* **CCP-4235:** Adding helm configuratons for SDG Mock app ([#138](https://github.com/bcgov/common-hosted-workflow/issues/138)) ([464e186](https://github.com/bcgov/common-hosted-workflow/commit/464e1865d8f9f6fb551aa1c6519ca2464c960af1))
* **CCP-4235:** Modify SDG Mock app to have multi test user support ([#136](https://github.com/bcgov/common-hosted-workflow/issues/136)) ([83379da](https://github.com/bcgov/common-hosted-workflow/commit/83379dac10dc949652f7f22661aa79926d141079))
* **CCP-4239:** add SonarCloud configuration ([#127](https://github.com/bcgov/common-hosted-workflow/issues/127)) ([2f9da2c](https://github.com/bcgov/common-hosted-workflow/commit/2f9da2cb848d1bbdafb2657d58ffc00e5c372307))
* **CCP-4242:** add documentation for DevX Teams Message workflow ([#129](https://github.com/bcgov/common-hosted-workflow/issues/129)) ([53813bc](https://github.com/bcgov/common-hosted-workflow/commit/53813bc8bfbf059ceab3af727bfb00e8a49771c1))
* CCP-4246 - Create and impliment cloud backup ([#187](https://github.com/bcgov/common-hosted-workflow/issues/187)) ([29b7fa2](https://github.com/bcgov/common-hosted-workflow/commit/29b7fa261b1b80a134d12a7d40bd174b49a5ae65))
* **CCP-4246:** add S3 URI style and standby recovery timeline to Postgres cluster template ([67ed799](https://github.com/bcgov/common-hosted-workflow/commit/67ed79948d95fa3244331e2e3ee32d4a20208544))
* **CCP-4246:** add storage configuration for pgo instances ([9f28f98](https://github.com/bcgov/common-hosted-workflow/commit/9f28f98793b812e07f0196ee075db03a3841d500))
* **CCP-4246:** increase PGO and pgBackRest storage sizes ([4ad33fe](https://github.com/bcgov/common-hosted-workflow/commit/4ad33fe7c99e83b07ab61467e26e0d5128ea56a8))
* **CCP-4246:** update dev-gold backup and data source configuration ([037b09f](https://github.com/bcgov/common-hosted-workflow/commit/037b09f302d88317edf0ca410a67ec546607e847))
* **CCP-4306:** add StatusCake source to DevX message connector ([#130](https://github.com/bcgov/common-hosted-workflow/issues/130)) ([ac1dfd6](https://github.com/bcgov/common-hosted-workflow/commit/ac1dfd6ea80cacb8db7f90033ee8c019a1e6f262))
* **CCP-4312:** update production URI to vanity URL ([#133](https://github.com/bcgov/common-hosted-workflow/issues/133)) ([ea504d3](https://github.com/bcgov/common-hosted-workflow/commit/ea504d3783a369b852d390eb2e8bc8b3e2205f42))
* **CCP-4313:** add flag to custom SSO to restrict login if no role is found ([559aef1](https://github.com/bcgov/common-hosted-workflow/commit/559aef1254d890cdafb8965bef657c950bcad781))
* **CCP-4319:** update user migration script ([3859454](https://github.com/bcgov/common-hosted-workflow/commit/38594547c6f8a620d7bf260d83d6c6c3393c3a3f))
* **CCP-4393:** Prefill form data CEHF from in sdg mock app ([#191](https://github.com/bcgov/common-hosted-workflow/issues/191)) ([e9e6999](https://github.com/bcgov/common-hosted-workflow/commit/e9e69997a845161aa877de297ed343b02bba7830))
* **CCP-4487:** add axios dependency ([297c239](https://github.com/bcgov/common-hosted-workflow/commit/297c239511fc71ed42b672582dc5103f037e5666))
* **CCP-4487:** add base path utilities ([c6a416e](https://github.com/bcgov/common-hosted-workflow/commit/c6a416ef0403010a4d2716fa6634dd01e07af481))
* **CCP-4487:** add BC Sans font assets and styles ([eb9fcdf](https://github.com/bcgov/common-hosted-workflow/commit/eb9fcdf64c7f577c424d37c5ffb545dee3c71f17))
* **CCP-4487:** add dark mode icons and standardize credential naming ([c71f00d](https://github.com/bcgov/common-hosted-workflow/commit/c71f00d1bebd8e1ed72e787943a6f843b896c21f))
* **CCP-4487:** add external-ui react application ([cbc10d1](https://github.com/bcgov/common-hosted-workflow/commit/cbc10d1e58734074b680f2d87bdeedd8117c50ef))
* **CCP-4487:** add runtime configuration endpoint and environment support ([7b0448d](https://github.com/bcgov/common-hosted-workflow/commit/7b0448d907b9b5c07620a6ad14a406ad8bd331ff))
* **CCP-4487:** add shadcn ui components and project configuration ([cafe398](https://github.com/bcgov/common-hosted-workflow/commit/cafe3980e4f1a20dd24ce84b6cb2a5690a522948))
* **CCP-4487:** add toggle and OIDC configuration support for external UI ([0556080](https://github.com/bcgov/common-hosted-workflow/commit/0556080663af19685c14151eeb172eb8f5108c50))
* **CCP-4487:** add UI API service and workflows endpoint ([dbd38f9](https://github.com/bcgov/common-hosted-workflow/commit/dbd38f9c319b07b45fbeb3f4a41fccf2389fbedb))
* **CCP-4487:** add workflow sharing and unsharing functionality to UI API ([8097f94](https://github.com/bcgov/common-hosted-workflow/commit/8097f94d2377f9e32dca923b962fb6591c423806))
* **CCP-4487:** configure external UI environment variables in helm values ([515ad99](https://github.com/bcgov/common-hosted-workflow/commit/515ad999f0604e4c43afd2993283264511cb7740))
* **CCP-4487:** configure Keycloak for SPA public client provisioning ([cb33250](https://github.com/bcgov/common-hosted-workflow/commit/cb3325090835a42434bb8cbc460308eed776dade))
* **CCP-4487:** enhance service and routes ([13b982f](https://github.com/bcgov/common-hosted-workflow/commit/13b982f7a39ea8bbb3a8fae3196031a8c61f3ce9))
* **CCP-4487:** fetch OIDC settings from backend at runtime ([b29587d](https://github.com/bcgov/common-hosted-workflow/commit/b29587d3f47644d1adcbf532ecd213c6d6d59c99))
* **CCP-4487:** implement OIDC JWT verification and UI API routes in external-hooks ([e1790db](https://github.com/bcgov/common-hosted-workflow/commit/e1790db3fee596ff79d73597ab338014c5c93d77))
* **CCP-4487:** implement subpath deployment support ([c68722d](https://github.com/bcgov/common-hosted-workflow/commit/c68722d4d175e1e32e1ad593ac224b0c7da2aad9))
* **CCP-4487:** implement workflow sharing and unsharing in UI ([612afeb](https://github.com/bcgov/common-hosted-workflow/commit/612afebdd47882caf9b8b71685617ee9e5ef5c14))
* **CCP-4487:** implement workflows list view and update navigation ([761df85](https://github.com/bcgov/common-hosted-workflow/commit/761df850e7d0ecc21e03edc5eb6cf4c6b839020a))
* **CCP-4487:** integrate adaptive card feed into sdg-mock-app ([135ae57](https://github.com/bcgov/common-hosted-workflow/commit/135ae57efc0de49b075e2662cab169d4c60105e2))
* **CCP-4487:** integrate external-ui with server and infrastructure ([8ceb8b6](https://github.com/bcgov/common-hosted-workflow/commit/8ceb8b6fd9d56a3c7a24e4f8e6a4e1f02a4c59ce))
* **CCP-4487:** integrate new ui components into layouts and pages ([7ec1068](https://github.com/bcgov/common-hosted-workflow/commit/7ec1068f8c4aa9aedbae1846744aaebb82e78b59))
* **CCP-4487:** relocate external-ui to root and integrate OIDC authentication ([724c318](https://github.com/bcgov/common-hosted-workflow/commit/724c318921b24a26aa7fa0c3626e5ad3ce403972))
* **CCP-4487:** remove /ui routing prefix and update OIDC configuration ([d4cc52b](https://github.com/bcgov/common-hosted-workflow/commit/d4cc52bcbe93452c990c02d23d0dfb81a83ce38c))
* **CCP-4487:** set rolling update deployment strategy for prod ([#186](https://github.com/bcgov/common-hosted-workflow/issues/186)) ([5fa5b11](https://github.com/bcgov/common-hosted-workflow/commit/5fa5b11b2a88359b0856cfb8ce02e14ba999b5e9))
* **CCP-4487:** standardize base path to /ui and update proxy configuration ([6d1516b](https://github.com/bcgov/common-hosted-workflow/commit/6d1516b6f295421a5df02c6c4c6e127256a2e10f))
* **CCP-4487:** support microsecond timestamps in datetime utility ([6646e97](https://github.com/bcgov/common-hosted-workflow/commit/6646e975bf326888f99f9186d7a54743399ec0dd))
* **CCP-4487:** update n8n base image to 2.21.7 ([9ca840a](https://github.com/bcgov/common-hosted-workflow/commit/9ca840adb9bfa61e59b831bdc2fc97f8c24e0657))
* **CCP-4645:** UI for Tenant Project Mapping (Admin and Non Admin View) ([#294](https://github.com/bcgov/common-hosted-workflow/issues/294)) ([d5bf322](https://github.com/bcgov/common-hosted-workflow/commit/d5bf3227743e6b456a249f5b82e61e1501957611))
* **CCP-4692:** add backend for access request system ([0b6154c](https://github.com/bcgov/common-hosted-workflow/commit/0b6154c3703554c00258266e85b6f65929aa7b99))
* **CCP-4692:** add loadMetadataOrNull to ExecutionRepository ([bbb0bf6](https://github.com/bcgov/common-hosted-workflow/commit/bbb0bf6659435a793676258c6c6668986f186bbe))
* **CCP-4692:** add standardized HTTP response helpers ([09d504a](https://github.com/bcgov/common-hosted-workflow/commit/09d504a86ace4029b7a9850e1fb3e54a10a9cf44))
* **CCP-4692:** add textarea component and access request backend service ([42bc601](https://github.com/bcgov/common-hosted-workflow/commit/42bc60145e143709c554c8010bb0be858704be34))
* **CCP-4692:** implement access request system and review pages ([9ea9cdf](https://github.com/bcgov/common-hosted-workflow/commit/9ea9cdf8292699dc1003d1c7e258d9bb15021e4e))
* **CCP-4692:** implement request context middleware and expose project data ([d238398](https://github.com/bcgov/common-hosted-workflow/commit/d2383989ef2a9141c971e67e2cb0af4a870a095e))
* **CCP-4692:** refactor access request page into reusable cards and forms ([8a85eb9](https://github.com/bcgov/common-hosted-workflow/commit/8a85eb9c3cc7ae1fcd7b296fa61dd95bfc99feba))
* **CCP-4692:** support project details in UI service context ([7e965bb](https://github.com/bcgov/common-hosted-workflow/commit/7e965bb0f293c5d24a5b317271ca420a38332a32))
* **CCP-4692:** update access request schema primary key and index ordering ([11bd058](https://github.com/bcgov/common-hosted-workflow/commit/11bd058601971580cdd074a4bb8198a5ae100884))
* **CCP-4696:** add secret management and Route to dns-probe Helm chart ([#224](https://github.com/bcgov/common-hosted-workflow/issues/224)) ([bff73b6](https://github.com/bcgov/common-hosted-workflow/commit/bff73b693eb1766a972d3565aed1092bb85994af))
* **CCP-4696:** implement DNS domain IP monitoring service with Helm Deployment ([#215](https://github.com/bcgov/common-hosted-workflow/issues/215)) ([5c4c1b5](https://github.com/bcgov/common-hosted-workflow/commit/5c4c1b595da4cf619d949e38f1b22ba3a0ecc291))
* **CCP-4733:** add logging for OIDC login redirect ([8578e08](https://github.com/bcgov/common-hosted-workflow/commit/8578e083135065bdf79ed574c96c2685ddec87b3))
* **CCP-4733:** implement backend OIDC authentication and session management ([57b6f87](https://github.com/bcgov/common-hosted-workflow/commit/57b6f87c7b37739ef7d5fc359395dc21a7766eb1))
* **CCP-4733:** include assets in non-UI routes ([840bd11](https://github.com/bcgov/common-hosted-workflow/commit/840bd11abb59316c4ab948b9b3f943a5e13f0e10))
* **CCP-4733:** log OIDC login flow initiation ([2aadb6b](https://github.com/bcgov/common-hosted-workflow/commit/2aadb6b0d83e22c1a1b2fa603eb0bab221f52ca7))
* **CCP-4733:** migrate external UI to backend-managed authentication ([4b1bc43](https://github.com/bcgov/common-hosted-workflow/commit/4b1bc43c310734c0905a573cac4a5a184116a9db))
* **CCP-4733:** modularize OIDC authentication and update configuration ([53af8b2](https://github.com/bcgov/common-hosted-workflow/commit/53af8b236bfaf91d12fc19b63bc52cb51a35ec62))
* **CCP-4733:** serve external hook frontend scripts as static assets ([2bd0795](https://github.com/bcgov/common-hosted-workflow/commit/2bd079584e13ec56841fd9804b30a14490da8ef6))
* **CCP-4733:** standardize environment variable handling in docker-compose ([169e26f](https://github.com/bcgov/common-hosted-workflow/commit/169e26ff4e5ccd046494516aa7bebbd744a7bc5a))
* **CCP-4733:** support redis password and standardize OIDC issuer environment variables ([853cb87](https://github.com/bcgov/common-hosted-workflow/commit/853cb874cc7b244b53bc3364334591b50ecbbb42))
* **CCP-4733:** update pgo backup schedules and datasource configuration ([72695c6](https://github.com/bcgov/common-hosted-workflow/commit/72695c6972d21809803a63aa1f33eab7ff29746b))
* **CCP-4739:** Added Actions and messages listing in External UI ([#253](https://github.com/bcgov/common-hosted-workflow/issues/253)) ([96be639](https://github.com/bcgov/common-hosted-workflow/commit/96be6394675d7182726db4b3a3b52d81447d49b5))
* **CCP-4753:** Creating message and action service to be used as a shared service ([#232](https://github.com/bcgov/common-hosted-workflow/issues/232)) ([3995231](https://github.com/bcgov/common-hosted-workflow/commit/39952312548f36c8e468b253b653337f55e87bc4))
* **CCP-4783:** add workflow trigger to WIL UI ([#332](https://github.com/bcgov/common-hosted-workflow/issues/332)) ([86a0fae](https://github.com/bcgov/common-hosted-workflow/commit/86a0faef12698ca336638bc621d0244a6cb63894))
* **CCP-4831:** add dynamic objectstorage-creds secret and fix backup storage image ([#275](https://github.com/bcgov/common-hosted-workflow/issues/275)) ([398ee62](https://github.com/bcgov/common-hosted-workflow/commit/398ee62eed94fd3aecd9b3d54f4f80e53e2fb51b))
* **CCP-4831:** add pg-dump backup on Gold and conditional restore on GoldDR ([#266](https://github.com/bcgov/common-hosted-workflow/issues/266)) ([34153f7](https://github.com/bcgov/common-hosted-workflow/commit/34153f7a0dd757fda74143415f3570e40e16bc89))
* **CCP-4831:** extend backup and restore to include n8n-custom database ([#283](https://github.com/bcgov/common-hosted-workflow/issues/283)) ([0d054b6](https://github.com/bcgov/common-hosted-workflow/commit/0d054b6fa5c80b8b6eb494b060d0b932fd1ae024))
* **CCP-4833:** Adding Tenant and its roles to session and whoami API endpoints ([#288](https://github.com/bcgov/common-hosted-workflow/issues/288)) ([bd06dcd](https://github.com/bcgov/common-hosted-workflow/commit/bd06dcd09df4f1c035adc592a2a65d2698ddbcd4))
* **CCP-4833:** CSTAR Service and front-end integration ([#285](https://github.com/bcgov/common-hosted-workflow/issues/285)) ([5b56801](https://github.com/bcgov/common-hosted-workflow/commit/5b56801bcfd7f148ea863a61cab3390dc84c6e8f))
* **CCP-4833:** Enabled group and role fetch from cstar and show message and actions based on user group and role values ([#307](https://github.com/bcgov/common-hosted-workflow/issues/307)) ([b84d84f](https://github.com/bcgov/common-hosted-workflow/commit/b84d84f1351aaf821ef42b75fd26c3dd64ffb3de))
* **CCP-4836:** add commitlint pre-commit hook and config ([7ec60d6](https://github.com/bcgov/common-hosted-workflow/commit/7ec60d617085b490e8914d4074a6614c389ec483))
* **CCP-4836:** add linting and pre-commit support for external packages ([b87eecf](https://github.com/bcgov/common-hosted-workflow/commit/b87eecffb71c7de87b5f240662ccfa5605060d31))
* **CCP-4836:** add PR pre-commit workflow and commitlint checks ([feec0e9](https://github.com/bcgov/common-hosted-workflow/commit/feec0e9be9e18bd8bde95673f322bf9367f49ff1))
* **CCP-4836:** support single-instance pgo values alongside instance lists ([6ed0267](https://github.com/bcgov/common-hosted-workflow/commit/6ed02679af29367027065fa38f887ea1085235fd))
* **CCP-4837:** add access request email notifications and templates ([8008196](https://github.com/bcgov/common-hosted-workflow/commit/80081960f10c77bb92ee7627e56318f28fe6d0e6))
* **CCP-4837:** add authz service configuration and environment settings ([ffeae69](https://github.com/bcgov/common-hosted-workflow/commit/ffeae698016da2ce648b72cc32e8934e39861315))
* **CCP-4837:** add CSS SSO role assignment on access request approval and surface new authz config ([5c4c8ff](https://github.com/bcgov/common-hosted-workflow/commit/5c4c8ffd7e24971b07094e39e81ca52d294d107c))
* **CCP-4837:** add disabled status to user serialization ([35f8954](https://github.com/bcgov/common-hosted-workflow/commit/35f89542d1a9f7e9394878d940e049e7dcf719bd))
* **CCP-4837:** add N8N_USER_SERVICE_PATH constant ([26fdea6](https://github.com/bcgov/common-hosted-workflow/commit/26fdea61f641297c358f1639226c8d22d6824e32))
* **CCP-4837:** add OIDC end session endpoint to config and discovery ([0f1c82f](https://github.com/bcgov/common-hosted-workflow/commit/0f1c82fcfbe36b6564b5c201407b9b9d01769dfe))
* **CCP-4837:** add permission flags to UI auth session and access controls ([b2713f6](https://github.com/bcgov/common-hosted-workflow/commit/b2713f6278bcad2b8143970b271d6b8477be171f))
* **CCP-4837:** add toast notification system and improve page feedback ([317fbf8](https://github.com/bcgov/common-hosted-workflow/commit/317fbf809910caf2d68d7fd3dd05af43a44fe771))
* **CCP-4837:** add workflow sharing and unsharing permissions with credential sync ([2fe7e67](https://github.com/bcgov/common-hosted-workflow/commit/2fe7e679a272b21d9b884446b1a8852b8c8067a5))
* **CCP-4837:** align chart structure with Crunchy PostgresCluster CRD ([77f23bf](https://github.com/bcgov/common-hosted-workflow/commit/77f23bf7a88085fdcd24681ccc967d8e9757d049))
* **CCP-4837:** centralize external-hooks environment config and use it across runtime ([d68e43f](https://github.com/bcgov/common-hosted-workflow/commit/d68e43f14722087d5e759a5297da11c8a0afede7))
* **CCP-4837:** clean up pgBackRest values for golddr overlays ([564016f](https://github.com/bcgov/common-hosted-workflow/commit/564016fd6fe3de502329a403237b5dfa7c22c871))
* **CCP-4837:** deduplicate session exchange requests and add tests ([237a26e](https://github.com/bcgov/common-hosted-workflow/commit/237a26e3eedd9d36ddcf86d772fb671645e00d2b))
* **CCP-4837:** derive OIDC redirect URLs from base URL and add logout flow ([8be409f](https://github.com/bcgov/common-hosted-workflow/commit/8be409ff869241d92f64433fed673f95b8894655))
* **CCP-4837:** enable pgBackRest config placeholder in dev golddr values ([66ce935](https://github.com/bcgov/common-hosted-workflow/commit/66ce9359da3784c9889d4f3fe9509a8cd9b504fc))
* **CCP-4837:** extend external hooks with mailer support and HTML sanitization ([2b7bb1d](https://github.com/bcgov/common-hosted-workflow/commit/2b7bb1d7741c9efb61c626e49562e7526a19c208))
* **CCP-4837:** gate access request page for pending non-admin users and hide it from admins ([9fdcd7c](https://github.com/bcgov/common-hosted-workflow/commit/9fdcd7cda7f264766a70d28459351558d2d14804))
* **CCP-4837:** handle disabled and role-less users in access request UI ([65c31b4](https://github.com/bcgov/common-hosted-workflow/commit/65c31b40f39b9a89ae1e73547bc2b5f358d5e655))
* **CCP-4837:** implement frontend session bootstrap and token refresh ([a521690](https://github.com/bcgov/common-hosted-workflow/commit/a5216909813ef453e2b013fffc53d93efd8549b5))
* **CCP-4837:** implement logout using OIDC end session endpoint ([94ca86c](https://github.com/bcgov/common-hosted-workflow/commit/94ca86c9f7e71d92fce6fc43daed338a498bb740))
* **CCP-4837:** implement OIDC token refresh and persistent storage ([e7cad14](https://github.com/bcgov/common-hosted-workflow/commit/e7cad1458993a7251b380500433f0a24d24bbd48))
* **CCP-4837:** implement secure session exchange and OIDC logout ([cc4d1e9](https://github.com/bcgov/common-hosted-workflow/commit/cc4d1e99fba77735aec7cfdd219a9d98582569a0))
* **CCP-4837:** improve access request email links ([353c76f](https://github.com/bcgov/common-hosted-workflow/commit/353c76f42ca0d558e172eb5640f7c455e4492052))
* **CCP-4837:** include reference files in entry ([fe89a79](https://github.com/bcgov/common-hosted-workflow/commit/fe89a793278f8009b315e302006d8705acf1e30c))
* **CCP-4837:** Migrate legacy database helper values to users-based PostgreSQL setup ([0270813](https://github.com/bcgov/common-hosted-workflow/commit/02708139dcefac27a02e03c28b72a264da2280a4))
* **CCP-4837:** notify admins individually and remove BCC support ([6340187](https://github.com/bcgov/common-hosted-workflow/commit/6340187627bbfa42314d7e4d150cbab92094beed))
* **CCP-4837:** replace auth context with shared session state and bootstrap flow ([0eb5157](https://github.com/bcgov/common-hosted-workflow/commit/0eb51570b98499bff25b96f6a65284b0cb318ddb))
* **CCP-4837:** resolve UI session identity and permissions in API responses ([9e33b2e](https://github.com/bcgov/common-hosted-workflow/commit/9e33b2efa00a808eed659784464ec30355fed46c))
* **CCP-4837:** simplify UI API responses and expose admin permission flag ([3afe3b9](https://github.com/bcgov/common-hosted-workflow/commit/3afe3b9afa1a35587d79e6c312b10459a5fe892c))
* **CCP-4837:** support UI_AUTH_USE_SEPARATE_TOKEN in session retrieval ([6d043b7](https://github.com/bcgov/common-hosted-workflow/commit/6d043b7fe7d8ecc66225c9e7bc66f6a43732750f))
* **CCP-4837:** support upstream OIDC access tokens and unify OIDC configuration ([3700770](https://github.com/bcgov/common-hosted-workflow/commit/3700770df096ea95ed0c587be4b60cfd45bc53e1))
* **CCP-4837:** sync credential sharing on workflow updates ([dac70f9](https://github.com/bcgov/common-hosted-workflow/commit/dac70f932de5d18d73fc68b21d136ca830314fd1))
* **CCP-4837:** update PGO values and templates for repo normalization ([99d63c2](https://github.com/bcgov/common-hosted-workflow/commit/99d63c221635a8ed74a0fc84779b7de8d6846ae9))
* **CCP-4863:** add /ui path option to ZAP scan workflow ([#297](https://github.com/bcgov/common-hosted-workflow/issues/297)) ([3dac915](https://github.com/bcgov/common-hosted-workflow/commit/3dac915a9f45fa22df851ce36b9021c469085f19))
* **CCP-4863:** add OWASP ZAP DAST workflow with restricted URL choices ([#287](https://github.com/bcgov/common-hosted-workflow/issues/287)) ([62a7492](https://github.com/bcgov/common-hosted-workflow/commit/62a7492c293c643aab6be04a41572e3afc9a8686))
* **CCP-5002:** disable non-webhook trigger nodes in GoldDR via NODES_EXCLUDE ([#318](https://github.com/bcgov/common-hosted-workflow/issues/318)) ([ba54fb1](https://github.com/bcgov/common-hosted-workflow/commit/ba54fb188e010774e84c8d9d085c542e69923ef4))
* **CCP-5009:** add release and deployment workflows ([7556aac](https://github.com/bcgov/common-hosted-workflow/commit/7556aacd25b87b9370a4d987da35e5d2e14fdffc))
* **CCP-5050:** use feature flags to enable features ([#328](https://github.com/bcgov/common-hosted-workflow/issues/328)) ([ed58232](https://github.com/bcgov/common-hosted-workflow/commit/ed582328307e8d5adc1b539d64979ddb81fc21c1))
* **CCP-5132:** add workflow visibility permissions and update portal navigation ([d9cf584](https://github.com/bcgov/common-hosted-workflow/commit/d9cf584e7e15560beb45e80eab6ffc985412d104))
* **CCP-5132:** extend OIDC refresh handling for token expiry and tenant reauth ([6601f97](https://github.com/bcgov/common-hosted-workflow/commit/6601f97ec9f1ebbd016f751544dd0c2a05e66983))
* **CCP-5132:** rename workflow hostnames across helm values ([cee2122](https://github.com/bcgov/common-hosted-workflow/commit/cee2122d05d1843c1316872b3cfb6fb3fb59644c))
* **CCP-5132:** replace SDG deployment workflow with standard deployment workflow ([d3863ef](https://github.com/bcgov/common-hosted-workflow/commit/d3863ef3d5796e8af027db55a640a50c4170e565))
* **CCP-5153:** add trigger deletion and improve creation validation ([#334](https://github.com/bcgov/common-hosted-workflow/issues/334)) ([bb0d0f4](https://github.com/bcgov/common-hosted-workflow/commit/bb0d0f4bdff1ad1404d77c568ada644f9c8e4e68))
* **CCP-5168:** assign tenant ID to personal project on approval ([#331](https://github.com/bcgov/common-hosted-workflow/issues/331)) ([58c11d3](https://github.com/bcgov/common-hosted-workflow/commit/58c11d3312976cfaf975a06bbc39323bab1c2411))
* **cd:** setting up database users on post hook ([#61](https://github.com/bcgov/common-hosted-workflow/issues/61)) ([1fbcc6f](https://github.com/bcgov/common-hosted-workflow/commit/1fbcc6ff04ea0be7022679ea2ae4946892810eb1))
* **ci:** add pre-commit checks ([44e67d2](https://github.com/bcgov/common-hosted-workflow/commit/44e67d263ee0c1e13bd0c5d2e93424aa601e48e1))
* **ci:** add SDG dedicated deployment ([c213c96](https://github.com/bcgov/common-hosted-workflow/commit/c213c9635b144355b5a353ef24eb2b9abc463b56))
* **ci:** create service account for deployment ([5b54c81](https://github.com/bcgov/common-hosted-workflow/commit/5b54c811332d10518b80302d43ad0733120afdb2))
* **community-nodes:** check authorization token in CHEFS node ([4c29fe3](https://github.com/bcgov/common-hosted-workflow/commit/4c29fe37eae0d9af17064dd753b7ab2ec4932855))
* **community-notes:** add CHEFS custom nodes ([c9af853](https://github.com/bcgov/common-hosted-workflow/commit/c9af85344f2968d95cbedd4af77d8c2110c8696e))
* **custom-api:** add a custom API to associate workflow and project ([1371790](https://github.com/bcgov/common-hosted-workflow/commit/1371790213c4f6175604254e50ef158e240d8934))
* **custom-api:** add a custom API to get user's personal project ([9906129](https://github.com/bcgov/common-hosted-workflow/commit/99061294fefef616c29dce34d8e3e2380887fdf4))
* **custom-nodes:** add node for backup container message transformation ([578a5c6](https://github.com/bcgov/common-hosted-workflow/commit/578a5c668dca68c35abc1c4c29c1aa704655ad2f))
* **custom-nodes:** add node for teams message transformation ([ba928da](https://github.com/bcgov/common-hosted-workflow/commit/ba928dac6663ca810bf1c80ff19de05400956935))
* **docs:** add developer guide ([5616b08](https://github.com/bcgov/common-hosted-workflow/commit/5616b084ce6469088f2ff5666c746b6b6fa77827))
* **helm:** add custom PGO chart ([4bb9d82](https://github.com/bcgov/common-hosted-workflow/commit/4bb9d82675b6130d753acb2bbd0b06a3659ca47d))
* **terraform:** add crunchydata api groups to service account ([f45967f](https://github.com/bcgov/common-hosted-workflow/commit/f45967fb1a63cf75fcdb7ed3d997e811c59e06ea))
* update Rocket.Chat user migration script ([828992c](https://github.com/bcgov/common-hosted-workflow/commit/828992c60cb23a5619361f3ab7da3610e68af42e))
* use typescript for external hooks ([e3e41be](https://github.com/bcgov/common-hosted-workflow/commit/e3e41be0d36bdfdb8a11824b8a4b2d998c25b185))

### Bug Fixes

* Added values-b0c13b-prod.yml ([#57](https://github.com/bcgov/common-hosted-workflow/issues/57)) ([b040a7e](https://github.com/bcgov/common-hosted-workflow/commit/b040a7ec28f2ce48ef6c096b819c13ef76869f12))
* added wait for build to complete on deploy action ([#81](https://github.com/bcgov/common-hosted-workflow/issues/81)) ([8da0962](https://github.com/bcgov/common-hosted-workflow/commit/8da0962759a183e3868164703ded21580b7e0086))
* **CCP-3885:** Added necessary Enum, Fixed NextCursor ([#69](https://github.com/bcgov/common-hosted-workflow/issues/69)) ([58e9b99](https://github.com/bcgov/common-hosted-workflow/commit/58e9b995519f2574cac50c37f941a47d8aa44eaa))
* **CCP-3890:** Added swagger UI for workflow interaction layer. ([#77](https://github.com/bcgov/common-hosted-workflow/issues/77)) ([0a920b3](https://github.com/bcgov/common-hosted-workflow/commit/0a920b38364995fb43615d7859140ba71a5525d3))
* **CCP-4055:** SDG mock app api backend ([#122](https://github.com/bcgov/common-hosted-workflow/issues/122)) ([3045871](https://github.com/bcgov/common-hosted-workflow/commit/304587100a6290a964322266ffac3001b87c6ce6))
* **CCP-4055:** Security fix to remove form api key and callback url from action object to frontend ([#126](https://github.com/bcgov/common-hosted-workflow/issues/126)) ([a2d0616](https://github.com/bcgov/common-hosted-workflow/commit/a2d0616d55a94c9e618cae1c04e3b18c9cdf1a74))
* **CCP-4139:** Removed pinned data from workflow export json file ([#134](https://github.com/bcgov/common-hosted-workflow/issues/134)) ([7e48889](https://github.com/bcgov/common-hosted-workflow/commit/7e4888928952e81b43f16d64f393379611b6f898))
* **CCP-4318:** handle bigint and circular refs in payloads and responses ([#152](https://github.com/bcgov/common-hosted-workflow/issues/152)) ([8611982](https://github.com/bcgov/common-hosted-workflow/commit/8611982b851ffe2f7b215f421eadc5ce5097b00b))
* **CCP-4318:** handle circular references and improve error reporting ([#154](https://github.com/bcgov/common-hosted-workflow/issues/154)) ([a7aaea9](https://github.com/bcgov/common-hosted-workflow/commit/a7aaea93c33887fda6bb165b81d93c5b224f5c08))
* **CCP-4487:** handle null and invalid date inputs in datetime formatter ([2a0a159](https://github.com/bcgov/common-hosted-workflow/commit/2a0a159dc9cfc2be7cc8a89f45e7633c8d8db27c))
* **CCP-4487:** handle undefined state in Sysdig transform ([5ed638f](https://github.com/bcgov/common-hosted-workflow/commit/5ed638f7b5103a8c7ac44a7a6224673c55bac412))
* **CCP-4733:** add protocol and port to UI_OIDC_REDIS_URL ([96dd476](https://github.com/bcgov/common-hosted-workflow/commit/96dd4761769248ffd1b323f7749a405c009eb8e4))
* **CCP-4836:** delete successful jobs before helm upgrade ([3807e03](https://github.com/bcgov/common-hosted-workflow/commit/3807e03da316bd778983149720cdf5b51d97e1f1))
* **CCP-4836:** preserve original error as cause in CSS SSO failures ([cc2e67c](https://github.com/bcgov/common-hosted-workflow/commit/cc2e67c82bb4a5f9626220b21a32dfbe74840e6f))
* **CCP-4836:** update action handlers to refresh interaction callback in an effect ([d0b9598](https://github.com/bcgov/common-hosted-workflow/commit/d0b9598a712c5e1b986c624ca6358e05b7659bd2))
* **CCP-4836:** update ZAP scan action version ([fb2923c](https://github.com/bcgov/common-hosted-workflow/commit/fb2923c7bfba143725575215971cce0fc9439aa8))
* **CCP-4837:** allow access requests for non-admin users without roles ([0145c5d](https://github.com/bcgov/common-hosted-workflow/commit/0145c5dbc3af105334694cd89642402c1ec51afe))
* **CCP-4837:** avoid rendering pgBackRest backups when no backup config is set ([ee9cefa](https://github.com/bcgov/common-hosted-workflow/commit/ee9cefa26f4b8f350365f754512ea8946b11e534))
* **CCP-4837:** resolve user column lookup for relation join columns and remove debug logging ([508c109](https://github.com/bcgov/common-hosted-workflow/commit/508c109f074f23523ab1f8912afdc36e5ac5b4dd))
* **CCP-4863:** disable issue writing and add UI URL options to ZAP scan ([#293](https://github.com/bcgov/common-hosted-workflow/issues/293)) ([aab7334](https://github.com/bcgov/common-hosted-workflow/commit/aab733427ba4310d6e24f9daa1826fa4c1925eb1))
* **CCP-4863:** fix ZAP scan workflow permissions and enable issue reporting ([f2ee096](https://github.com/bcgov/common-hosted-workflow/commit/f2ee09669f169820e24656ccb3c75a35c01dc7db))
* **CCP-4863:** simplify ZAP scan workflow by removing /ui path option ([#309](https://github.com/bcgov/common-hosted-workflow/issues/309)) ([d5255fc](https://github.com/bcgov/common-hosted-workflow/commit/d5255fcae0f656571b3d4721c0b7db6e69404252))
* **CCP-5009:** restrict workflow permissions for production deploy ([4cc7501](https://github.com/bcgov/common-hosted-workflow/commit/4cc75015eff66b762aa4403930a6df748d4ce679))
* **CCP-5132:** fallback to subject-based n8n user identity ([ef81466](https://github.com/bcgov/common-hosted-workflow/commit/ef81466d603e96cd49b530c5881e4b4a4475b349))
* **CCP-5132:** store refresh tokens as raw values ([ddde9af](https://github.com/bcgov/common-hosted-workflow/commit/ddde9af6dc91eca7e0c3a3704559b8f262049a69))
* **CCP-5132:** switch postgres cluster instances to parse yaml output ([88ce168](https://github.com/bcgov/common-hosted-workflow/commit/88ce16870389e09c9f59cadfdae3d62cac95c102))
* **core:** use idir guid as n8nUser.id in session response ([#313](https://github.com/bcgov/common-hosted-workflow/issues/313)) ([b8b6c1c](https://github.com/bcgov/common-hosted-workflow/commit/b8b6c1cd99315df3e2b0ec6cd8e0aa41c63d760b))
* **devops-sdg-mock:** Passing image tag of sdg mock app to main file ([#195](https://github.com/bcgov/common-hosted-workflow/issues/195)) ([b251600](https://github.com/bcgov/common-hosted-workflow/commit/b2516000d5a2e0aa88ce33c9029886f8f96e7c09))
* **devops:** Removing corepack usage sdg app because of permission issue ([8c8ad8d](https://github.com/bcgov/common-hosted-workflow/commit/8c8ad8d709abbee0a9569fd0c9f5a22a1faa2861))
* **docker-compose:** Tell postgres where to store data ([#112](https://github.com/bcgov/common-hosted-workflow/issues/112)) ([eb32e92](https://github.com/bcgov/common-hosted-workflow/commit/eb32e92239fe3d1d0fb3b633adf908895968bc91))
* refactored wrapper name ([#80](https://github.com/bcgov/common-hosted-workflow/issues/80)) ([7c24987](https://github.com/bcgov/common-hosted-workflow/commit/7c249873b6835d659f6f14994df4398b6eeb5987))
* remove helm hooks in jobs ([#72](https://github.com/bcgov/common-hosted-workflow/issues/72)) ([480f59e](https://github.com/bcgov/common-hosted-workflow/commit/480f59e6c4287e78d64536e36dd5e582d5ee7657))
* reverting runner version, this fixes missing oc binary. ([#151](https://github.com/bcgov/common-hosted-workflow/issues/151)) ([de31057](https://github.com/bcgov/common-hosted-workflow/commit/de31057cb4c719fe18022b05257c5e55f8eb6fae))

### Documentation

* **CCP-4313:** add documentation for custom OIDC ([cff2f72](https://github.com/bcgov/common-hosted-workflow/commit/cff2f72bdf6fdbcc46f96f0f57940802d1722eb7))
* **CCP-4692:** add backend architecture overview ([b50637c](https://github.com/bcgov/common-hosted-workflow/commit/b50637c8a686ceb39d13617609cb7956e493ab4b))
* **CCP-4733:** update sandbox setup instructions for .env usage ([515a9bb](https://github.com/bcgov/common-hosted-workflow/commit/515a9bb125b34c3b2c315b106758ef9ef0f11fe1))
* **CCP-5132:** add csr generation details for workflow domain ([740bf9f](https://github.com/bcgov/common-hosted-workflow/commit/740bf9f8e875193c73bbce9f1dfeae449ea46464))
* **CCP-5132:** add high-level architecture overview ([03582e0](https://github.com/bcgov/common-hosted-workflow/commit/03582e0b8f3c1cb32809255870b7eb653cdc7da4))
* **CCP:4891:** add FOI workflow integration document ([#327](https://github.com/bcgov/common-hosted-workflow/issues/327)) ([916267c](https://github.com/bcgov/common-hosted-workflow/commit/916267c14b519e5d0277feeec0740883d6ff4265))
* **CCP:5149:** add FOI workflow mapping and outbound documents ([#336](https://github.com/bcgov/common-hosted-workflow/issues/336)) ([a4e3ffd](https://github.com/bcgov/common-hosted-workflow/commit/a4e3ffd831aa0c4e70e32fa7ab44622781d02b2e))
* **custom-nodes:** update docs ([ae6f87f](https://github.com/bcgov/common-hosted-workflow/commit/ae6f87f594d8e2c21034c043fac85752b87ceb45))

### Code Refactoring

* **CCP-4319:** restructure external API endpoint routes ([b179897](https://github.com/bcgov/common-hosted-workflow/commit/b17989706b07111471344ae70693ba6fcc0c9330))
* **CCP-4487:** extract n8n data access logic into repository classes ([574294a](https://github.com/bcgov/common-hosted-workflow/commit/574294ab0b586908b6bd3e2eff86529075258a57))
* **CCP-4487:** extract reusable SQL query logic in n8n repositories ([b0e7ae4](https://github.com/bcgov/common-hosted-workflow/commit/b0e7ae44b3ec923a5b87054ea701b6012a1170f3))
* **CCP-4487:** remove standalone adaptivecard service and CI integrations ([7a35a0e](https://github.com/bcgov/common-hosted-workflow/commit/7a35a0e9921e88894c12b24279b8a3eceea7fc7e))
* **CCP-4487:** rename DevXConnectorApi to DevXConnector ([f6b6f74](https://github.com/bcgov/common-hosted-workflow/commit/f6b6f740aae21654563a651754dd43db464ac02b))
* **CCP-4487:** rename DevXConnectorApi to DevXConnector ([#183](https://github.com/bcgov/common-hosted-workflow/issues/183)) ([1f2b2ba](https://github.com/bcgov/common-hosted-workflow/commit/1f2b2baeece595d348c26b44fe8cfab278dae233))
* **CCP-4487:** update node and credential icons and remove legacy assets ([e53b360](https://github.com/bcgov/common-hosted-workflow/commit/e53b36071e7936296440d20024e2249e19f2b335))
* **CCP-4487:** use n8n repositories in UiApiService ([d8fde06](https://github.com/bcgov/common-hosted-workflow/commit/d8fde06c84028bc3c6ffd1e17c7153e892aee728))
* **CCP-4496:** consolidate deployment logic into reusable workflow templates ([f4623b5](https://github.com/bcgov/common-hosted-workflow/commit/f4623b50314be1e21ac66c91e2ca242640e59517))
* **CCP-4692:** align repository interfaces and decouple query construction ([c1fc23d](https://github.com/bcgov/common-hosted-workflow/commit/c1fc23d4a2be7b8b271fb25349b3a8846f05f805))
* **CCP-4692:** centralize admin role check logic ([97ced25](https://github.com/bcgov/common-hosted-workflow/commit/97ced25239a845459735211aa5dd98a4b3b982d0))
* **CCP-4692:** consolidate validated json response helpers ([e459788](https://github.com/bcgov/common-hosted-workflow/commit/e4597889725994de829fdeea9ff55af138a38d86))
* **CCP-4692:** format response helper calls in route handlers ([26d497d](https://github.com/bcgov/common-hosted-workflow/commit/26d497d3be180cd59ed498fec97242dd067b2ac0))
* **CCP-4692:** introduce repository services to encapsulate data access ([7751bd2](https://github.com/bcgov/common-hosted-workflow/commit/7751bd2361c9a55a9fd39e7c8efb015155f6d125))
* **CCP-4692:** move ListPaginationSince type to api/types ([03e546b](https://github.com/bcgov/common-hosted-workflow/commit/03e546b7413cd3221e70b481f9a805035734e211))
* **CCP-4692:** move n8n validation logic to project-access service ([fc5deac](https://github.com/bcgov/common-hosted-workflow/commit/fc5deac0a047af0f9f7d2fc4d9b2a7726c28c621))
* **CCP-4692:** move workflow-interaction-layer repositories to custom directory ([6195218](https://github.com/bcgov/common-hosted-workflow/commit/61952184e9bad61bfb10f34284e4ecc82c782e10))
* **CCP-4692:** replace ApiKeyService with direct userRepository in auth middleware ([1716284](https://github.com/bcgov/common-hosted-workflow/commit/1716284a3ac3de14b70995bad28057035d189550))
* **CCP-4692:** replace repository services with direct repository objects ([8295360](https://github.com/bcgov/common-hosted-workflow/commit/829536097ce18261806a0c65204ff97e540e352d))
* **CCP-4692:** simplify repository injection, rename n8n types, and move project access logic ([aca34c6](https://github.com/bcgov/common-hosted-workflow/commit/aca34c676ab2534bebc83bce5552f6d0fa3f9db1))
* **CCP-4692:** simplify type export statements ([5b8740f](https://github.com/bcgov/common-hosted-workflow/commit/5b8740f9882d32cabc3d11d7fadcddb091e2026b))
* **CCP-4692:** standardize error response format and apply helpers to routes ([6e91846](https://github.com/bcgov/common-hosted-workflow/commit/6e918460ea77af97ac59971981de7a3eed0b01c1))
* **CCP-4692:** update customRepositories type to CustomRepositories ([0e3ae3b](https://github.com/bcgov/common-hosted-workflow/commit/0e3ae3bda11664b63d50cbc94541f7c9f0e02191))
* **CCP-4692:** use per-route request context middleware in UI API ([d0e078b](https://github.com/bcgov/common-hosted-workflow/commit/d0e078b67f187dfd421cba4edf684b6fb6aa598b))
* **CCP-4733:** extract shared OIDC provider and n8n helpers ([028403f](https://github.com/bcgov/common-hosted-workflow/commit/028403f8e87bb7915fe5da18f8cb90f2c85a127b))
* **CCP-4733:** migrate OIDC logic to modular api structure ([4fd0dd0](https://github.com/bcgov/common-hosted-workflow/commit/4fd0dd06932565bb95340fb8c2fed21f1f4b027a))
* **CCP-4733:** modernize OIDC helpers and clean up hook context usage ([0ca7742](https://github.com/bcgov/common-hosted-workflow/commit/0ca7742d1fe92eb133680915e3f60f39508efc63))
* **CCP-4733:** modularize api bootstrapping and standardize route handling ([52bd81a](https://github.com/bcgov/common-hosted-workflow/commit/52bd81a8782fdb1c84140f9363fe10e69ec824d9))
* **CCP-4733:** replace regex with manual string parsing for email validation and base64url encoding ([f6b2115](https://github.com/bcgov/common-hosted-workflow/commit/f6b2115db6efd285f579502a022afaf4c060f840))
* **CCP-4733:** standardize api types and decompose ui-api services ([a4da8d0](https://github.com/bcgov/common-hosted-workflow/commit/a4da8d0991d3720c7182cb5447c39715b418fcc3))
* **CCP-4733:** standardize file formatting and line endings ([a451d91](https://github.com/bcgov/common-hosted-workflow/commit/a451d91f44220e118342723f5d024d5f811bd846))
* **CCP-4837:** convert CSS SSO client helpers to a service class ([0eb4ecc](https://github.com/bcgov/common-hosted-workflow/commit/0eb4ecc898c04887f934a2ce46277c1451912c9a))
* **CCP-4837:** introduce service wrappers for n8n internal services ([af03471](https://github.com/bcgov/common-hosted-workflow/commit/af034719e35027dbb0b1c2dcfd35c94ed59bc53f))
* **CCP-4837:** remove unused htmlToPlainText method ([2fabd38](https://github.com/bcgov/common-hosted-workflow/commit/2fabd38b2552e47175483df37e1c51917c9c6486))
* **CCP-4837:** simplify oidc session type naming ([6cb94be](https://github.com/bcgov/common-hosted-workflow/commit/6cb94be44c0c201850ddbbe16df7c25db0c9473f))
* **CCP-4837:** use ESM imports and add types for sanitize-html ([a99c1f2](https://github.com/bcgov/common-hosted-workflow/commit/a99c1f2a38bbbd221fe8b909641c538cbd51c886))
* **CCP-4837:** use globalThis and simplify app bootstrapping ([49e54c7](https://github.com/bcgov/common-hosted-workflow/commit/49e54c7e34e97761a34345f1692ba38d1c24da11))
* **CCP-4837:** use Permissions type import in UI OIDC helper ([cb7148c](https://github.com/bcgov/common-hosted-workflow/commit/cb7148c4afdbd878adca9731f10ea73ead01506c))
