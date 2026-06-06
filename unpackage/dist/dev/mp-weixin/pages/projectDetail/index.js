"use strict";
const common_vendor = require("../../common/vendor.js");
const common_api_index = require("../../common/api/index.js");
const _sfc_main = {
  computed: {
    projectStatLine() {
      const p = this.project;
      const parts = [];
      if (p.viewCount != null && p.viewCount !== "")
        parts.push(`浏览 ${p.viewCount}`);
      if (p.applyCount != null && p.applyCount !== "")
        parts.push(`申请 ${p.applyCount}`);
      if (p.favoriteCount != null && p.favoriteCount !== "")
        parts.push(`收藏 ${p.favoriteCount}`);
      return parts.length ? parts.join(" · ") : "";
    },
    roleOptionLabels() {
      const roles = Array.isArray(this.project.roles) ? this.project.roles : [];
      return roles.map((r, idx) => `${r.role || `角色${idx + 1}`}（剩余${this.calcRemainQuota(r)}）`);
    },
    profileResumeText() {
      if (this.profileResume.fileId) {
        return `当前可复用：${this.profileResume.fileName || "个人简历"}`;
      }
      return "开启「复用个人简历」后将从服务端拉取你在「我的简历」中的附件；也可关闭开关并上传本次投递简历";
    },
    /** 按换行分段，小程序里 <text> 的 pre-wrap 不稳定，用块级更可靠 */
    detailParagraphs() {
      const raw = this.project.detail == null ? "" : String(this.project.detail);
      if (!raw.trim())
        return ["暂无介绍"];
      return raw.split(/\r?\n/);
    },
    featuresParagraphs() {
      const raw = this.project.projectFeatures == null ? "" : String(this.project.projectFeatures);
      if (!raw.trim())
        return [];
      return raw.split(/\r?\n/);
    }
  },
  data() {
    return {
      projectId: "",
      /** 从「我发起的项目」进入时为 true，不展示「立即沟通」 */
      hideCommunicate: false,
      /** 当前登录用户是否曾向本项目投递（本地记录 + 接口字段） */
      hasAppliedToProject: false,
      /** 与 POST /favorite/project/{id} 返回的 data.isFavored 一致 */
      isFavored: false,
      favoriteLoading: false,
      project: {
        id: "",
        name: "",
        belongTrack: "",
        projectType: "",
        level: null,
        levelLabel: "",
        allowCrossMajor: false,
        projectFeatures: "",
        tags: "",
        tagList: [],
        deadlineText: "",
        releaseText: "",
        status: null,
        statusLabel: "",
        viewCount: null,
        applyCount: null,
        favoriteCount: null,
        auditLabel: "",
        leaderAvatar: "",
        leaderName: "",
        publisherUserId: "",
        detail: "",
        roles: [],
        isAnonymous: false,
        contactInfo: ""
      },
      applying: false,
      showApplyPopup: false,
      profileResume: {
        fileId: null,
        fileName: ""
      },
      applyForm: {
        roleIndex: 0,
        applyReason: "",
        useProfileResume: false,
        customResumeFileId: null,
        customResumeFileName: "",
        applicationAttachmentFileId: null,
        applicationAttachmentFileName: ""
      }
    };
  },
  onLoad(options) {
    const id = (options == null ? void 0 : options.projectId) || (options == null ? void 0 : options.id);
    const hc = options == null ? void 0 : options.hideCommunicate;
    this.hideCommunicate = hc === "1" || hc === "true" || hc === true;
    if (id) {
      this.projectId = String(id);
      this.syncAppliedFromStorageOnly();
      this.getProjectDetailFromApi();
    } else {
      common_vendor.index.showToast({
        title: "参数错误",
        icon: "none",
        duration: 2e3
      });
    }
  },
  onShow() {
    if (this.hideCommunicate || !this.projectId)
      return;
    this.hasAppliedToProject = this.hasAppliedToProject || this.hasLocalApplied(this.projectId);
  },
  methods: {
    hasLocalApplied(projectId) {
      if (!projectId)
        return false;
      const m = common_vendor.index.getStorageSync("userAppliedProjectIds") || {};
      return !!m[String(projectId)];
    },
    markProjectAppliedStorage(projectId) {
      if (!projectId)
        return;
      const m = { ...common_vendor.index.getStorageSync("userAppliedProjectIds") || {} };
      m[String(projectId)] = { at: Date.now() };
      common_vendor.index.setStorageSync("userAppliedProjectIds", m);
    },
    syncAppliedFromStorageOnly() {
      this.hasAppliedToProject = this.hasLocalApplied(this.projectId);
    },
    resolveAppliedFromApi(data) {
      if (!data || typeof data !== "object")
        return false;
      const keys = ["hasApplied", "alreadyApplied", "appliedByMe", "myApplied", "userApplied", "hasApply", "applied"];
      for (let i = 0; i < keys.length; i++) {
        const v = data[keys[i]];
        if (v === true || v === 1 || v === "1" || v === "true")
          return true;
      }
      const st = data.myApplicationStatus ?? data.applicationStatus ?? data.myApplyStatus;
      if (st != null && st !== "" && String(st) !== "0")
        return true;
      if (data.myApplication != null && typeof data.myApplication === "object")
        return true;
      return false;
    },
    syncAppliedStateFromDetail(data) {
      const fromApi = this.resolveAppliedFromApi(data);
      const fromLocal = this.hasLocalApplied(this.projectId);
      this.hasAppliedToProject = !!(fromApi || fromLocal);
    },
    levelLabel(level) {
      const n = Number(level);
      const m = { 1: "校级", 2: "省级", 3: "国家级" };
      return m[n] != null ? m[n] : "";
    },
    projectStatusLabel(status) {
      const n = Number(status);
      const m = { 0: "草拟", 1: "实施中", 2: "招募中", 3: "已完成", 4: "已终止" };
      return m[n] != null ? m[n] : "";
    },
    auditStatusLabel(auditStatus) {
      if (auditStatus === void 0 || auditStatus === null || auditStatus === "")
        return "";
      const n = Number(auditStatus);
      const m = { 0: "待审核", 1: "审核已通过", 2: "审核未通过" };
      return m[n] != null ? m[n] : "";
    },
    formatDetailDateTime(iso) {
      if (iso == null || iso === "")
        return "";
      const d = new Date(iso);
      if (Number.isNaN(d.getTime())) {
        const s = String(iso);
        return s.length >= 16 ? s.slice(0, 16).replace("T", " ") : s;
      }
      const y = d.getFullYear();
      const m = `${d.getMonth() + 1}`.padStart(2, "0");
      const day = `${d.getDate()}`.padStart(2, "0");
      const hh = `${d.getHours()}`.padStart(2, "0");
      const mm = `${d.getMinutes()}`.padStart(2, "0");
      return `${y}-${m}-${day} ${hh}:${mm}`;
    },
    roleReqLines(text) {
      return String(text || "").split(/\r?\n/);
    },
    async getProjectDetailFromApi() {
      try {
        const res = await common_api_index.api.getProjectDetail(this.projectId);
        const data = res == null ? void 0 : res.data;
        if (data == null || data.projectId == null) {
          common_vendor.index.showToast({ title: "加载失败", icon: "none" });
          return;
        }
        const pub = data.publisherInfo || {};
        const anon = data.isAnonymous === true || data.isAnonymous === 1 || data.isAnonymous === "1" || data.isAnonymous === "true";
        const tagsRaw = data.tags != null ? String(data.tags) : "";
        const tagList = tagsRaw.split(/[,，、]/).map((s) => s.trim()).filter(Boolean);
        const favored = data.isFavored === true || data.isFavored === 1 || data.isFavored === "1" || data.isFavored === "true" || data.isFavorite === true || data.favored === true;
        this.isFavored = !!favored;
        this.syncAppliedStateFromDetail(data);
        this.project = {
          id: data.projectId,
          name: data.name || "",
          belongTrack: data.belongTrack || "",
          projectType: data.projectType || "",
          level: data.level != null ? Number(data.level) : null,
          levelLabel: this.levelLabel(data.level),
          allowCrossMajor: !!data.allowCrossMajor,
          projectFeatures: data.projectFeatures != null ? String(data.projectFeatures) : "",
          tags: tagsRaw,
          tagList,
          deadlineText: this.formatDetailDateTime(data.deadlineRecruit),
          releaseText: this.formatDetailDateTime(data.releaseTime),
          status: data.status != null ? Number(data.status) : null,
          statusLabel: this.projectStatusLabel(data.status),
          viewCount: data.viewCount,
          applyCount: data.applyCount,
          favoriteCount: data.favoriteCount,
          auditLabel: this.auditStatusLabel(data.auditStatus),
          leaderAvatar: anon ? "" : pub.avatar || "",
          leaderName: anon ? "匿名用户" : pub.nickname || "发布者",
          publisherUserId: anon ? "" : String(pub.userId || ""),
          detail: data.projectIntro || "",
          roles: Array.isArray(data.roleRequirements) ? data.roleRequirements : [],
          isAnonymous: anon,
          contactInfo: anon ? data.contactInfo || "" : ""
        };
      } catch (e) {
        common_vendor.index.__f__("error", "at pages/projectDetail/index.vue:471", e);
        common_vendor.index.showToast({ title: "网络异常", icon: "none" });
      }
    },
    async onToggleFavorite() {
      var _a, _b;
      if (!this.projectId || this.favoriteLoading)
        return;
      const token = common_vendor.index.getStorageSync("access-token");
      if (!token) {
        common_vendor.index.showToast({ title: "请先登录", icon: "none" });
        setTimeout(() => common_vendor.index.navigateTo({ url: "/pages/login/login" }), 300);
        return;
      }
      this.favoriteLoading = true;
      const wasFavored = this.isFavored;
      try {
        const res = await common_api_index.api.toggleFavoriteProject(this.projectId);
        const next = (_a = res == null ? void 0 : res.data) == null ? void 0 : _a.isFavored;
        this.isFavored = next === true || next === 1 || next === "1" || next === "true";
        common_vendor.index.showToast({ title: this.isFavored ? "已收藏" : "已取消收藏", icon: "none" });
        const fc = Number(this.project.favoriteCount);
        if (Number.isFinite(fc)) {
          if (!wasFavored && this.isFavored)
            this.project.favoriteCount = fc + 1;
          else if (wasFavored && !this.isFavored)
            this.project.favoriteCount = Math.max(0, fc - 1);
        }
        common_vendor.index.__f__("log", "at pages/projectDetail/index.vue:496", "✅ 项目详情接口联调成功", this.project);
      } catch (e) {
        common_vendor.index.__f__("error", "at pages/projectDetail/index.vue:498", e);
        common_vendor.index.showToast({ title: ((_b = e == null ? void 0 : e.data) == null ? void 0 : _b.message) || (e == null ? void 0 : e.message) || "操作失败", icon: "none" });
      } finally {
        this.favoriteLoading = false;
      }
    },
    // 跳转到队长个人页
    goToLeaderPage() {
      if (this.project.isAnonymous)
        return;
      const uid = encodeURIComponent(this.project.publisherUserId || "");
      const name = encodeURIComponent(this.project.leaderName || "");
      const avatar = encodeURIComponent(this.project.leaderAvatar || "");
      common_vendor.index.navigateTo({
        url: `/pages/userProfile/userProfile?userId=${uid}&userName=${name}&avatar=${avatar}`
      });
    },
    // 立即沟通（打开统一表单）
    handleCommunicate() {
      const token = common_vendor.index.getStorageSync("access-token");
      if (!token) {
        common_vendor.index.showToast({ title: "请先登录", icon: "none" });
        setTimeout(() => common_vendor.index.navigateTo({ url: "/pages/login/login" }), 300);
        return;
      }
      if (this.applying)
        return;
      const roles = Array.isArray(this.project.roles) ? this.project.roles : [];
      if (roles.length === 0) {
        common_vendor.index.showToast({ title: "该项目暂无可投递角色", icon: "none" });
        return;
      }
      this.openApplyPopup();
    },
    openApplyPopup() {
      this.applyForm.roleIndex = 0;
      this.applyForm.applyReason = "";
      this.applyForm.customResumeFileId = null;
      this.applyForm.customResumeFileName = "";
      this.applyForm.applicationAttachmentFileId = null;
      this.applyForm.applicationAttachmentFileName = "";
      this.hydrateProfileResumeFromCache();
      this.applyForm.useProfileResume = !!this.profileResume.fileId;
      this.showApplyPopup = true;
    },
    closeApplyPopup() {
      if (this.applying)
        return;
      this.showApplyPopup = false;
    },
    selectApplyRole(index) {
      this.applyForm.roleIndex = Number(index || 0);
    },
    async onUseProfileResumeChange(e) {
      var _a, _b, _c;
      const checked = !!((_a = e == null ? void 0 : e.detail) == null ? void 0 : _a.value);
      if (!checked) {
        this.applyForm.useProfileResume = false;
        return;
      }
      if (this.profileResume.fileId) {
        this.applyForm.useProfileResume = true;
        return;
      }
      const localResume = common_vendor.index.getStorageSync("userApplyResume") || {};
      if (localResume == null ? void 0 : localResume.fileId) {
        this.profileResume.fileId = localResume.fileId;
        this.profileResume.fileName = localResume.fileName || "我的简历";
        this.applyForm.useProfileResume = true;
        return;
      }
      try {
        common_vendor.index.showLoading({ title: "加载简历…" });
        const res = await common_api_index.api.getMyUploadedFiles({ targetType: 1, page: 1, size: 10 });
        const list = this.normalizeUploadedFilesRes(res);
        if (list.length && ((_b = list[0]) == null ? void 0 : _b.fileId)) {
          this.syncApplyResumeCacheFromList(list);
          this.profileResume.fileId = list[0].fileId;
          this.profileResume.fileName = list[0].fileName || "我的简历";
          this.applyForm.useProfileResume = true;
        } else {
          common_vendor.index.showToast({ title: "暂无可复用简历，请先在「我的简历」上传", icon: "none" });
          this.applyForm.useProfileResume = false;
        }
      } catch (err) {
        common_vendor.index.__f__("error", "at pages/projectDetail/index.vue:583", err);
        common_vendor.index.showToast({
          title: ((_c = err == null ? void 0 : err.data) == null ? void 0 : _c.message) || (err == null ? void 0 : err.message) || "加载失败",
          icon: "none"
        });
        this.applyForm.useProfileResume = false;
      } finally {
        common_vendor.index.hideLoading();
      }
    },
    normalizeUploadedFilesRes(res) {
      const d = res == null ? void 0 : res.data;
      if (Array.isArray(d))
        return d;
      if (d && Array.isArray(d.list))
        return d.list;
      if (d && Array.isArray(d.records))
        return d.records;
      return [];
    },
    syncApplyResumeCacheFromList(list) {
      if (!Array.isArray(list) || !list.length) {
        common_vendor.index.removeStorageSync("userApplyResume");
        return;
      }
      const latest = list[0];
      common_vendor.index.setStorageSync("userApplyResume", {
        fileId: latest.fileId,
        fileName: latest.fileName || "",
        fileUrl: latest.fileUrl || ""
      });
    },
    /** 仅读本地缓存，打开弹窗不请求接口；勾选「复用」时再拉列表 */
    hydrateProfileResumeFromCache() {
      const localResume = common_vendor.index.getStorageSync("userApplyResume") || {};
      if (localResume == null ? void 0 : localResume.fileId) {
        this.profileResume.fileId = localResume.fileId;
        this.profileResume.fileName = localResume.fileName || "我的简历";
      } else {
        this.profileResume.fileId = null;
        this.profileResume.fileName = "";
      }
    },
    async onUploadApplyResume() {
      const file = await this.uploadOptionalFile(1, "投递简历");
      if (!(file == null ? void 0 : file.fileId))
        return;
      this.applyForm.customResumeFileId = file.fileId;
      this.applyForm.customResumeFileName = file.fileName || "已上传简历";
    },
    async onUploadApplyAttachment() {
      const file = await this.uploadOptionalFile(5, "其他附件");
      if (!(file == null ? void 0 : file.fileId))
        return;
      this.applyForm.applicationAttachmentFileId = file.fileId;
      this.applyForm.applicationAttachmentFileName = file.fileName || "已上传附件";
    },
    clearApplyResume() {
      this.applyForm.customResumeFileId = null;
      this.applyForm.customResumeFileName = "";
    },
    clearApplyAttachment() {
      this.applyForm.applicationAttachmentFileId = null;
      this.applyForm.applicationAttachmentFileName = "";
    },
    chooseLocalFile(label) {
      return new Promise((resolve, reject) => {
        if (typeof common_vendor.index.chooseMessageFile === "function") {
          common_vendor.index.chooseMessageFile({
            count: 1,
            type: "file",
            success: (res) => {
              var _a;
              const file = (_a = res == null ? void 0 : res.tempFiles) == null ? void 0 : _a[0];
              const filePath = (file == null ? void 0 : file.path) || (file == null ? void 0 : file.tempFilePath) || "";
              resolve(filePath || "");
            },
            fail: (e) => {
              if (String((e == null ? void 0 : e.errMsg) || "").includes("cancel"))
                resolve("");
              else
                reject(e);
            }
          });
          return;
        }
        common_vendor.index.chooseImage({
          count: 1,
          sizeType: ["compressed"],
          sourceType: ["album", "camera"],
          success: (res) => {
            var _a;
            return resolve(((_a = res == null ? void 0 : res.tempFilePaths) == null ? void 0 : _a[0]) || "");
          },
          fail: (e) => {
            if (String((e == null ? void 0 : e.errMsg) || "").includes("cancel"))
              resolve("");
            else
              reject(e);
          }
        });
      });
    },
    async uploadOptionalFile(targetType, label) {
      const filePath = await this.chooseLocalFile(label);
      if (!filePath) {
        return null;
      }
      try {
        common_vendor.index.showLoading({ title: `上传${label}中...` });
        const res = await common_api_index.api.uploadFile({ filePath, targetType, isTemp: false });
        const file = res == null ? void 0 : res.data;
        const fileId = file == null ? void 0 : file.fileId;
        if (!fileId) {
          throw new Error(`${label}上传失败`);
        }
        common_vendor.index.showToast({ title: `${label}上传成功`, icon: "success" });
        return file;
      } finally {
        common_vendor.index.hideLoading();
      }
    },
    calcRemainQuota(role) {
      const quota = Number((role == null ? void 0 : role.memberQuota) || 0);
      const current = Number((role == null ? void 0 : role.currentMembers) || 0);
      const remain = quota - current;
      return Number.isFinite(remain) && remain >= 0 ? remain : 0;
    },
    async submitApplyFromPopup() {
      const roles = Array.isArray(this.project.roles) ? this.project.roles : [];
      const selected = roles[this.applyForm.roleIndex];
      if (!(selected == null ? void 0 : selected.requirementId)) {
        common_vendor.index.showToast({ title: "请选择有效角色", icon: "none" });
        return;
      }
      const applyReason = String(this.applyForm.applyReason || "").trim();
      if (!applyReason) {
        common_vendor.index.showToast({ title: "请填写申请理由", icon: "none" });
        return;
      }
      let customResumeFileId = null;
      if (this.applyForm.useProfileResume) {
        customResumeFileId = this.profileResume.fileId || null;
      } else {
        customResumeFileId = this.applyForm.customResumeFileId || null;
      }
      const applicationAttachmentFileId = this.applyForm.applicationAttachmentFileId || null;
      await this.submitApply(selected.requirementId, applyReason, {
        customResumeFileId,
        applicationAttachmentFileId
      });
    },
    async submitApply(requirementId, applyReason, extra = {}) {
      var _a, _b;
      this.applying = true;
      try {
        const payload = {
          requirementId: Number(requirementId),
          applyReason
        };
        if (extra.customResumeFileId)
          payload.customResumeFileId = Number(extra.customResumeFileId);
        if (extra.applicationAttachmentFileId)
          payload.applicationAttachmentFileId = Number(extra.applicationAttachmentFileId);
        const res = await common_api_index.api.applyProject(this.projectId, payload);
        this.markProjectAppliedStorage(this.projectId);
        this.hasAppliedToProject = true;
        common_vendor.index.showToast({
          title: ((_a = res == null ? void 0 : res.data) == null ? void 0 : _a.message) || "投递成功",
          icon: "success"
        });
        this.showApplyPopup = false;
      } catch (e) {
        common_vendor.index.__f__("error", "at pages/projectDetail/index.vue:755", "投递失败", e);
        common_vendor.index.showToast({
          title: ((_b = e == null ? void 0 : e.data) == null ? void 0 : _b.message) || (e == null ? void 0 : e.message) || "投递失败",
          icon: "none"
        });
      } finally {
        this.applying = false;
      }
    }
  }
};
if (!Array) {
  const _component_Avatar = common_vendor.resolveComponent("Avatar");
  _component_Avatar();
}
function _sfc_render(_ctx, _cache, $props, $setup, $data, $options) {
  return common_vendor.e({
    a: common_vendor.t($data.isFavored ? "★" : "☆"),
    b: common_vendor.t($data.favoriteLoading ? "…" : $data.isFavored ? "已收藏" : "收藏"),
    c: $data.isFavored ? 1 : "",
    d: $data.favoriteLoading ? 1 : "",
    e: common_vendor.o((...args) => $options.onToggleFavorite && $options.onToggleFavorite(...args), "f2"),
    f: common_vendor.t($data.project.name),
    g: $data.project.statusLabel
  }, $data.project.statusLabel ? {
    h: common_vendor.t($data.project.statusLabel)
  } : {}, {
    i: $data.project.belongTrack
  }, $data.project.belongTrack ? {
    j: common_vendor.t($data.project.belongTrack)
  } : {}, {
    k: $data.project.projectType
  }, $data.project.projectType ? {
    l: common_vendor.t($data.project.projectType)
  } : {}, {
    m: $data.project.levelLabel
  }, $data.project.levelLabel ? {
    n: common_vendor.t($data.project.levelLabel)
  } : {}, {
    o: common_vendor.t($data.project.allowCrossMajor ? "允许跨专业" : "不允许跨专业"),
    p: $data.project.deadlineText || $data.project.releaseText || $options.projectStatLine
  }, $data.project.deadlineText || $data.project.releaseText || $options.projectStatLine ? common_vendor.e({
    q: $data.project.deadlineText
  }, $data.project.deadlineText ? {
    r: common_vendor.t($data.project.deadlineText)
  } : {}, {
    s: $data.project.releaseText
  }, $data.project.releaseText ? {
    t: common_vendor.t($data.project.releaseText)
  } : {}, {
    v: $data.project.auditLabel
  }, $data.project.auditLabel ? {
    w: common_vendor.t($data.project.auditLabel)
  } : {}, {
    x: $options.projectStatLine
  }, $options.projectStatLine ? {
    y: common_vendor.t($options.projectStatLine)
  } : {}) : {}, {
    z: !$data.hideCommunicate && $data.hasAppliedToProject
  }, !$data.hideCommunicate && $data.hasAppliedToProject ? {} : {}, {
    A: common_vendor.p({
      src: $data.project.leaderAvatar,
      size: 56
    }),
    B: common_vendor.t($data.project.leaderName),
    C: !$data.project.isAnonymous
  }, !$data.project.isAnonymous ? {} : {}, {
    D: !$data.project.isAnonymous
  }, !$data.project.isAnonymous ? {} : {}, {
    E: common_vendor.o((...args) => $options.goToLeaderPage && $options.goToLeaderPage(...args), "e7"),
    F: $data.project.isAnonymous && $data.project.contactInfo
  }, $data.project.isAnonymous && $data.project.contactInfo ? {
    G: common_vendor.t($data.project.contactInfo)
  } : {}, {
    H: $data.project.projectFeatures
  }, $data.project.projectFeatures ? {
    I: common_vendor.f($options.featuresParagraphs, (line, i, i0) => {
      return {
        a: common_vendor.t(line),
        b: "feat-" + i,
        c: common_vendor.n(!line ? "detail-para--blank" : "")
      };
    })
  } : {}, {
    J: $data.project.tagList && $data.project.tagList.length
  }, $data.project.tagList && $data.project.tagList.length ? {
    K: common_vendor.f($data.project.tagList, (t, ti, i0) => {
      return {
        a: common_vendor.t(t),
        b: ti
      };
    })
  } : {}, {
    L: common_vendor.f($options.detailParagraphs, (line, i, i0) => {
      return {
        a: common_vendor.t(line),
        b: "intro-" + i,
        c: common_vendor.n(!line ? "detail-para--blank" : "")
      };
    }),
    M: $data.project.roles && $data.project.roles.length
  }, $data.project.roles && $data.project.roles.length ? {
    N: common_vendor.f($data.project.roles, (r, idx, i0) => {
      return common_vendor.e({
        a: common_vendor.t(r.role),
        b: common_vendor.t(r.memberQuota),
        c: common_vendor.t(r.currentMembers != null ? r.currentMembers : 0),
        d: r.recruitRequirements
      }, r.recruitRequirements ? {
        e: common_vendor.f($options.roleReqLines(r.recruitRequirements), (reqLine, ri, i1) => {
          return {
            a: common_vendor.t(reqLine),
            b: ri,
            c: common_vendor.n(!reqLine ? "role-req-para--blank" : "")
          };
        })
      } : {}, {
        f: idx
      });
    })
  } : {}, {
    O: !$data.hideCommunicate
  }, !$data.hideCommunicate ? common_vendor.e({
    P: $data.hasAppliedToProject
  }, $data.hasAppliedToProject ? {} : {}, {
    Q: common_vendor.t($data.hasAppliedToProject ? "再次投递" : "立即沟通"),
    R: common_vendor.o((...args) => $options.handleCommunicate && $options.handleCommunicate(...args), "8f")
  }) : {}, {
    S: $data.showApplyPopup
  }, $data.showApplyPopup ? common_vendor.e({
    T: common_vendor.t($data.hasAppliedToProject ? "再次投递" : "申请加入项目"),
    U: common_vendor.o((...args) => $options.closeApplyPopup && $options.closeApplyPopup(...args), "15"),
    V: common_vendor.f($options.roleOptionLabels, (roleLabel, idx, i0) => {
      return {
        a: common_vendor.t(roleLabel),
        b: idx,
        c: $data.applyForm.roleIndex === idx ? 1 : "",
        d: common_vendor.o(($event) => $options.selectApplyRole(idx), idx)
      };
    }),
    W: $data.applyForm.applyReason,
    X: common_vendor.o(($event) => $data.applyForm.applyReason = $event.detail.value, "a5"),
    Y: $data.applyForm.useProfileResume,
    Z: common_vendor.o((...args) => $options.onUseProfileResumeChange && $options.onUseProfileResumeChange(...args), "4d"),
    aa: common_vendor.t($options.profileResumeText),
    ab: !$data.applyForm.useProfileResume
  }, !$data.applyForm.useProfileResume ? common_vendor.e({
    ac: common_vendor.o((...args) => $options.onUploadApplyResume && $options.onUploadApplyResume(...args), "15"),
    ad: common_vendor.t($data.applyForm.customResumeFileName || "未上传"),
    ae: $data.applyForm.customResumeFileId
  }, $data.applyForm.customResumeFileId ? {
    af: common_vendor.o((...args) => $options.clearApplyResume && $options.clearApplyResume(...args), "a0")
  } : {}) : {}, {
    ag: common_vendor.o((...args) => $options.onUploadApplyAttachment && $options.onUploadApplyAttachment(...args), "05"),
    ah: common_vendor.t($data.applyForm.applicationAttachmentFileName || "未上传（可选）"),
    ai: $data.applyForm.applicationAttachmentFileId
  }, $data.applyForm.applicationAttachmentFileId ? {
    aj: common_vendor.o((...args) => $options.clearApplyAttachment && $options.clearApplyAttachment(...args), "d0")
  } : {}, {
    ak: common_vendor.t($options.roleOptionLabels[$data.applyForm.roleIndex] || "未选择"),
    al: common_vendor.t($data.applyForm.applyReason ? "已填写" : "未填写"),
    am: common_vendor.t($data.applyForm.useProfileResume ? $data.profileResume.fileName || "复用个人简历" : $data.applyForm.customResumeFileName || "未上传"),
    an: common_vendor.t($data.applyForm.applicationAttachmentFileName || "未上传（可选）"),
    ao: common_vendor.o((...args) => $options.closeApplyPopup && $options.closeApplyPopup(...args), "08"),
    ap: common_vendor.t($data.applying ? "提交中…" : $data.hasAppliedToProject ? "确认再次投递" : "提交申请"),
    aq: $data.applying,
    ar: common_vendor.o((...args) => $options.submitApplyFromPopup && $options.submitApplyFromPopup(...args), "4d"),
    as: common_vendor.o(() => {
    }, "b9"),
    at: common_vendor.o((...args) => $options.closeApplyPopup && $options.closeApplyPopup(...args), "a8")
  }) : {}, {
    av: $data.hideCommunicate ? 1 : "",
    aw: !$data.hideCommunicate && $data.hasAppliedToProject ? 1 : ""
  });
}
const MiniProgramPage = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["render", _sfc_render], ["__scopeId", "data-v-809ade6b"]]);
wx.createPage(MiniProgramPage);
//# sourceMappingURL=../../../.sourcemap/mp-weixin/pages/projectDetail/index.js.map
