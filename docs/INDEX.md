# 📚 LMS Documentation Index

**Last Updated**: December 10, 2026
**LMS Version**: 2.13.0 (AetherLearn redesign; 2.0.0 and 2.1.0 released 2026-12-08, 2.1.1 and 2.2.0 on 2026-12-09, 2.2.1 to 2.7.0 on 2026-12-10, 2.8.0 to 2.11.0 on 2026-12-11, 2.12.0 and 2.13.0 on 2026-12-12)
**Production URL**: https://lms.gagneet.com

---

## 📑 Quick Links

| Category | Document | Description |
|----------|----------|-------------|
| 🚀 **Getting Started** | [README](../README.md) | Project overview and quick start |
| 📖 **User Guides** | [Guides by role](user-guides/roles/README.md) | Student, parent, tutor, assessor, supervisor, centre admin, finance admin, super admin; tours for parents and students |
| 🧠 **Mind map** | [AetherLearn at a glance](architecture/product-mindmap.md) | What it does by role, and what is planned next |
| 🗂️ **Tasks** | [Task index](../tasks/README.md) | Active slices (lessons, guides, ops, curriculum…) and the archive |
| 🔧 **Setup** | [Production Deployment](deployment-operations/deployment-production.md) | Full production setup guide |
| 🏗️ **Architecture** | [Technical Implementation](architecture/technical-implementation.md) | System architecture and design |
| 📊 **Latest Changes** | [Changelog](../CHANGELOG.md) | Release history, one entry per tag |
| 🧭 **Feature maps** | [FeatureTrace index](featuretrace/FEATURETRACE_INDEX.md) | Flowchart, mind map and tour for every `@featuretrace` tag |
| 🛠️ **Tech docs** | [Generated tech docs](tech/generated/index.md) | OpenAPI, schema, architecture and feature-group mind maps (`repolens docs generate`) |
| 🔎 **Code rules** | [Repository rules](repolens/README.md) | Function lens, one concept one owner ([owners](repolens/canonical_owners.yaml)), generated artefacts |
| 🔌 **API** | [API Documentation](api-reference/api.md) | Endpoints, incl. the v2 absences and supervisor-money routes |
| 🆕 **Latest Deployment** | [Feb 18 Maintenance](deployment-operations/DEPLOYMENT-2026-02-18-MAINTENANCE.md) | Most recent deployment record |

---

## 📂 Documentation Structure

### 1. 🚀 Deployment & Operations

#### Deployment Records (Newest First)
| Document | Date | Description |
|----------|------|-------------|
| [Feb 18 Maintenance](deployment-operations/DEPLOYMENT-2026-02-18-MAINTENANCE.md) | 2026-02-18 | ESLint v9, nav fixes, student help page (v1.6.0) |
| [Phase 1.1 Deployment](deployment-operations/DEPLOYMENT-2026-02-13-PHASE-1.1.md) | 2026-02-13 | Parent dashboard, tutor portal pages (v1.1.0–v1.4.0) |
| [Deployment Status](deployment-operations/deployment-status.md) | Live | Current production status |
| [Implementation Summary](deployment-operations/implementation-summary.md) | 2026-02-13 | Phase 1 deployment details |

#### Deployment Guides
| Document | Purpose | For |
|----------|---------|-----|
| [Production Deployment](deployment-operations/deployment-production.md) | Complete production deployment guide | DevOps, Admins |
| [Deployment Quick Start](deployment-operations/deployment-quickstart.md) | Quick setup reference | Developers |
| [Deployment Guide](deployment-operations/deployment.md) | Local, Vercel, Docker options | Developers |
| [Deployment Notes](deployment-operations/deployment-notes.md) | Tailwind CSS and build notes | Developers |
| [Rate Limits](deployment-operations/deployment-notes-rate-limits.md) | Nginx rate limiting config | DevOps |

#### Infrastructure
| Document | Purpose | For |
|----------|---------|-----|
| [CloudFlare Tunnel Setup](deployment-operations/cloudflare-tunnel-setup.md) | Tunnel configuration | DevOps |
| [CloudFlare Dashboard](deployment-operations/cloudflare-dashboard-setup.md) | Dashboard hostname setup | DevOps |

---

### 2. 🏗️ Implementation & Planning

#### Implementation Summaries (Newest First)
| Document | Date | Description |
|----------|------|-------------|
| [Feb 18 Maintenance Summary](implementation-records/IMPLEMENTATION-SUMMARY-2026-02-18.md) | 2026-02-18 | ESLint migration, nav fixes, student help page analysis |
| [Feb 2026 Comprehensive Summary](implementation-records/IMPLEMENTATION-SUMMARY-FEB-2026.md) | 2026-02-13 | Phase 1.1 full implementation |
| [Feb 12 Summary](implementation-records/IMPLEMENTATION-SUMMARY-2026-02-12.md) | 2026-02-12 | Initial Phase 1 design system |
| [Changelog](implementation-records/CHANGELOG.md) | Live | Original-build implementation notes (v0.4.0–v1.9.0); release history in root CHANGELOG.md |

#### Planning & Specification
| Document | Purpose | Status |
|----------|---------|--------|
| [Database Plan](implementation-records/DB-PLAN.md) | Database schema & seed data plan | ✅ Complete |
| [Product Requirements](implementation-records/PO-PRD.md) | Product Owner requirements | ✅ Complete |
| [API Specification](implementation-records/TPM-API-SPEC.md) | Technical API specs | 🚧 44 endpoints defined |
| [Test Plan](implementation-records/TEST-PLAN.md) | Testing strategy | ✅ Expanded Feb 2026 |
| [UX Wireframes](implementation-records/UX-WIREFRAMES.md) | UI/UX designs | ✅ Complete |
| [Architecture Decisions](implementation-records/ADR.md) | Architectural decisions | ✅ Complete |

#### Domain Specifications
The per-domain spec files were retired; the current schema, by model, is generated: [Schema](tech/generated/schema.md) and
[Architecture](tech/generated/architecture.md) (`repolens docs generate`).

---

### 3. 📋 Features & Design

#### Feature Documentation
| Document | Purpose | Audience |
|----------|---------|----------|
| [Features Overview](architecture/features.md) | Complete feature inventory | All |
| [API Documentation](api-reference/api.md) | REST API endpoints | Developers |
| [Business Analysis](business/business-technical-analysis.md) | Business vision & technical architecture | Product, Business |
| [Technical Implementation](architecture/technical-implementation.md) | Technical specs & wireframes | Developers |

#### Comprehensive Specifications
| Document | Purpose | Detail Level |
|----------|---------|--------------|
| [LMS Comprehensive](architecture/lms-comprehensive.md) | Full system specification | High |
| [Extended Operations](architecture/lms-extended-operations.md) | Operations features | High |
| [UX & Gamification](architecture/ux_gamification_and_design_patterns_for_aetherlearn_lms.md) | UX patterns & gamification | High |

---

### 4. 📖 Implementation Features (Master Specifications)

#### Core Documentation
| Document | Purpose | Pages |
|----------|---------|-------|
| [Master Index](architecture/1_lms_master_index.md) | Documentation navigation | Overview |
| [Technical Architecture](architecture/2_lms_technical_architecture.md) | System architecture | Detailed |
| [Full API Specification](api-reference/3_lms_full_api_specification.md) | Complete API docs | Comprehensive |
| [Database Schema](architecture/4_lms_database_schema_data_models.md) | Data models & relationships | Complete |
| [User Journey](architecture/5_lms_user_journey_expereince_flows.md) | User experience flows | Detailed |
| [Role Features](architecture/6_lms_role_specific_features.md) | Features by role | Comprehensive |
| [UI/UX Wireframes](architecture/7_lms_ui_ux_wireframes.md) | Interface designs | Visual |
| [Infrastructure DevOps](architecture/8_lms_infrastructure_devops_specs.md) | DevOps & infrastructure | Technical |
| [Roadmap](architecture/9_lms_roadmap_delivery_plan.md) | Delivery timeline | Strategic |

#### Supporting Documentation
| Document | Purpose | Type |
|----------|---------|------|
| [Data Dictionary](research/lms_full_data_dictionary.md) | Complete data reference | Reference |
| [Branding Guide](architecture/lms_branding_style_guide.md) | Brand guidelines | Design |
| [User Manual](user-guides/lms_centre_onboarding_user_manual.md) | Centre onboarding | Guide |
| [GitHub Structure](research/lms_github_ready_folder_structure.md) | Repository organization | Reference |
| [Pitch Deck](business/lms_pitch_deck_for_investors.md) | Investor presentation | Business |
| [Consolidated PDF](research/lms_consolidated_pdf_version.md) | All-in-one documentation | Reference |

---

### 5. 🔧 User Guides

| Document | Purpose | Audience |
|----------|---------|----------|
| [Quick Reference](user-guides/quickstart.md) | Common operations cheat sheet | All Users |
| [Troubleshooting](user-guides/troubleshooting.md) | Common issues & solutions | Developers, Admins |
| [Comprehensive Vision](user-guides/comprehensive_lms_vision_and_requirements.md) | Product vision & requirements | Product, Business |

---

## 🎯 Documentation by Role

### For Developers
1. **Start Here**: [README](../README.md) → [Quick Start](deployment-operations/deployment-quickstart.md)
2. **Architecture**: [Technical Implementation](architecture/technical-implementation.md)
3. **API**: [API Documentation](api-reference/api.md) → [API Specification](implementation-records/TPM-API-SPEC.md)
4. **Database**: [Database Plan](implementation-records/DB-PLAN.md) → [Schema](architecture/4_lms_database_schema_data_models.md)
5. **Testing**: [Test Plan](implementation-records/TEST-PLAN.md)

### For DevOps/Admins
1. **Setup**: [Production Deployment](deployment-operations/deployment-production.md)
2. **Infrastructure**: [CloudFlare Setup](deployment-operations/cloudflare-tunnel-setup.md)
3. **Monitoring**: [Health Checks](deployment-operations/deployment-status.md)
4. **Troubleshooting**: [Troubleshooting Guide](user-guides/troubleshooting.md)
5. **Rate Limits**: [Nginx Configuration](deployment-operations/deployment-notes-rate-limits.md)

### For Product/Business
1. **Vision**: [Business Analysis](business/business-technical-analysis.md)
2. **Features**: [Features Overview](architecture/features.md)
3. **Requirements**: [Product Requirements](implementation-records/PO-PRD.md)
4. **Roadmap**: [Delivery Plan](architecture/9_lms_roadmap_delivery_plan.md)
5. **User Experience**: [User Journey](architecture/5_lms_user_journey_expereince_flows.md)

### For Designers
1. **UX**: [UX Wireframes](implementation-records/UX-WIREFRAMES.md)
2. **Design Patterns**: [UX & Gamification](architecture/ux_gamification_and_design_patterns_for_aetherlearn_lms.md)
3. **Branding**: [Branding Guide](architecture/lms_branding_style_guide.md)
4. **Wireframes**: [UI/UX Designs](architecture/7_lms_ui_ux_wireframes.md)

---

## 📊 Implementation Status

### ✅ Phase 1.2 (Current — Feb 18, 2026)

**Tooling**
- ✅ ESLint v9 flat config (`eslint.config.mjs`)
- ✅ `npm run lint` restored (0 errors, 13 warnings)
- ✅ `npm run lint:fix` script added

**Pages (87 routes)**
- ✅ All role dashboards (Admin, Supervisor, Teacher, Student, Parent)
- ✅ Student portal: Homework, Goals, Awards, Achievements, Gamification, Chat, **Help** (new)
- ✅ Tutor portal: Home (workload), Today's Sessions (run-sheet), Planner, History, Content Library, Assessments, Students, Sessions, Marking, Resources
- ✅ Admin: Users, Courses, Analytics
- ✅ 19 nav links redirect to working pages (no 404s)

**Tests (8 spec files)**
- ✅ `home.spec.ts` — Home page and login portals
- ✅ `login.spec.ts` — Authentication flow
- ✅ `dashboard.spec.ts` — Role-based dashboards
- ✅ `theme-and-navigation.spec.ts` — Theme and navigation
- ✅ `tutor-pages.spec.ts` — Tutor portal pages
- ✅ `student-features.spec.ts` — Student feature pages
- ✅ `api-health.spec.ts` — API health and auth
- ✅ `navigation-redirects.spec.ts` — Nav link validity
- ✅ `tests/README.md` — Full test documentation

**Schema & Database**
- ✅ 60+ models across 5 domains
- ✅ Comprehensive seed data (3-month history, 13 demo accounts)
- ✅ Multi-tenancy enforcement

**Infrastructure**
- ✅ PM2 cluster (4 instances, port 3001)
- ✅ Nginx reverse proxy with rate limiting
- ✅ CloudFlare tunnel + SSL
- ✅ Health check: `{"status":"healthy","database":"connected"}`

### 🚧 Pending (Future Sessions)

**Supervisor Sub-pages** (currently redirect to main dashboard)
- `/dashboard/supervisor/financial`, `/attendance`, `/tutors`, `/transactions`
- `/dashboard/supervisor/reports`, `/fees`, `/tutor-payments`, `/budget`

**Parent Sub-pages** (currently redirect to parent dashboard)
- `/dashboard/parent/progress`, `/sessions`, `/homework`, `/achievements`, `/payments`, `/messages`

**Admin Sub-pages** (currently redirect)
- `/admin/centers` → needs center management UI
- `/admin/awards` → needs award configuration UI

**Lint Warnings (13)**
- All `<img>` vs `<Image>` advisories — image optimization improvements

---

## 🔍 Finding Documentation

### By Topic

**Authentication & Security**
- [Security](../README.md#-security)
- [RBAC](../lib/rbac.ts)
- [Audit Logging](implementation-records/DB-PLAN.md#governance-audit-logging)

**Database**
- [Schema Overview](../README.md#-database-schema)
- [Database Plan](implementation-records/DB-PLAN.md)
- [Data Models](architecture/4_lms_database_schema_data_models.md)
- [Data Dictionary](research/lms_full_data_dictionary.md)

**API Development**
- [API Docs](api-reference/api.md)
- [API Specification](implementation-records/TPM-API-SPEC.md)
- [Full API Spec](api-reference/3_lms_full_api_specification.md)

**Deployment**
- [Local Development](deployment-operations/deployment.md)
- [Production Setup](deployment-operations/deployment-production.md)
- [Quick Start](deployment-operations/deployment-quickstart.md)

**Features**
- [Feature List](architecture/features.md)
- [Schema (generated)](tech/generated/schema.md)
- [Product mind map](architecture/product-mindmap.md)
- [Role Features](architecture/6_lms_role_specific_features.md)

---

## 📝 Documentation Standards

### File Naming
- Use lowercase with hyphens: `deployment-production.md`
- Prefix numbered sequences: `1_lms_master_index.md`

### Document Structure
1. **Title & Metadata** - Document name, date, version
2. **Overview** - Purpose and audience
3. **Content** - Main documentation
4. **References** - Related documents
5. **Status** - Implementation status if applicable

### Status Indicators
- ✅ **Complete** - Fully implemented and tested
- 🚧 **In Progress** - Currently being worked on
- 📝 **Planned** - Documented but not started
- ⏳ **Pending** - Waiting for dependencies
- 🎯 **Priority** - Next to be implemented

---

## 🔗 External Resources

- **Production App**: https://lms.gagneet.com
- **Health Check**: https://lms.gagneet.com/api/health
- **GitHub Repository**: https://github.com/gagneet/learning-management-system
- **Next.js Docs**: https://nextjs.org/docs
- **Prisma Docs**: https://www.prisma.io/docs
- **Tailwind CSS**: https://tailwindcss.com/docs

---

## 📞 Support & Contact

For questions or issues:
1. Check [Troubleshooting Guide](user-guides/troubleshooting.md)
2. Review relevant documentation
3. Check [GitHub Issues](https://github.com/gagneet/learning-management-system/issues)

---

**Note**: This index is automatically maintained. Last regenerated after Phase 1 implementation completion.
