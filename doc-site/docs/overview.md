---
title: Common Hosted Workflow (CHWF)
sidebar_label: Overview
sidebar_position: 0
---

# Common Hosted Workflow (CHWF)

**Managed by:** Workflow Team

**Overview:** Common Hosted Workflow is a shared workflow automation platform for BC Government teams. The platform runs on the BC Gov Private Cloud (OpenShift) and includes BC Government nodes, sign-in and role controls, and a Workflow User Portal where users act on workflow tasks.

**Who it's for:** BC Government project teams that need to automate business processes, including teams moving workflows off Camunda.

## Why should I use this

Common Hosted Workflow automates the work that happens between people, approvals and systems, so staff spend less time coordinating work and more time completing it.

Instead of relying on:

- Email chains
- Manual follow-ups
- Spreadsheets
- Status update meetings
- Sticky notes and reminders

business groups can use Common Hosted Workflow to:

- Coordinate work across existing government systems
- Route requests automatically
- Capture approvals
- Send notifications and reminders
- Track progress in real time
- Maintain audit trails
- Connect existing government systems
- Reduce manual administrative effort

### Current features

The feature list will keep growing.

- **Connect to CHEFS, Notify and CDOGS without building the integration:** Ready-made nodes link a workflow to CHEFS forms, Notify email and SMS, and Common Document Generation Service (CDOGS) documents.
- **Handle approvals and forms in one place:** Staff complete the approvals, forms and other tasks assigned to them in the Workflow User Portal. A CHEFS form submission or a button in the portal can start a workflow.
- **Reuse existing Camunda business rules:** The DMN Decision Table node runs decision tables exported from Camunda Modeler.
- **Automate work that involves sensitive information:** The platform is approved for information up to and including Protected B. Only members of a business group's project can see that project's workflows, credentials and execution history, and workflow data is hidden from routine view in the execution history.
- **Stay available during a data-centre outage:** The platform runs in the Gold cluster in Kamloops, with a standby in the Gold DR cluster in Calgary that is always running. If the Kamloops cluster fails, the Calgary standby keeps running workflows that do not use trigger nodes or Workflow User Portal integrations.

## About this component

### Price

Free

### Price details

There are no costs for ministry teams to use Common Hosted Workflow.

### Service level support

- Support hours: Monday to Friday, 9:00 AM to 5:00 PM Pacific Time. Support is not available 24/7 or on statutory holidays.
- Availability: 99.95% for workflows that use no trigger nodes and no Workflow User Portal integration; 99.5% for all other workflows.

### Additional technical information

Additional nodes:

- **Document Text Extractor:** reads text from PDFs and runs OCR on scanned PDF pages and image files.
- **Multi Webhook Wait:** holds a workflow until several approvals or callbacks arrive.
- **OIDC Token:** gets access tokens from identity providers.
- **Key Value Store:** holds reusable configuration values.

### Requirements and restrictions

- Anyone with an IDIR account can sign in to the Workflow User Portal and submit an access request, with a justification, for a personal project. A platform administrator reviews each request. After joining a business group's tenant, a user can move workflows from the personal project to the business group's team project, if the user's CSTAR roles allow it.
- Each project team builds and owns its workflows and credentials, and is responsible for handling personal information correctly.
- Platform administrators can cap the number of workflow executions per project per week and per year.
- During a failover to Gold DR, trigger-based workflows and Workflow User Portal integrations are paused.

## Getting started

1. An IDIR user requests a tenant for the business group in [CSTAR (Connected Services, Team Access, and Roles)](https://connect.digital.gov.bc.ca/). A CSTAR operations admin approves or rejects the request, and the requester becomes the first tenant owner. See [Tenant requests](https://bcgov.github.io/tenant-management-system/docs/tenant-management/tenant-approval-workflow).
2. The tenant owner adds Workflow Service to the tenant under **Connected services** in CSTAR. See [Tenant association](https://bcgov.github.io/tenant-management-system/docs/connected-service-integration/tenant-association).
3. Tenant owners and user admins assign the Workflow Service editor or viewer role to the groups of users who need access to the business group's workflows.
4. Users sign in to the [Workflow User Portal](https://workflow.digital.gov.bc.ca/ui/) with IDIR. The business group's team project appears at sign-in.

## Support

**Links:**

- Source code: [github.com/bcgov/common-hosted-workflow](https://github.com/bcgov/common-hosted-workflow)
