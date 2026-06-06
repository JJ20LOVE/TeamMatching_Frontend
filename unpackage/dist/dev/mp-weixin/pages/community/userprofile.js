"use strict";
const common_vendor = require("../../common/vendor.js");
const common_api_index = require("../../common/api/index.js");
const _sfc_main = {
  data() {
    return {
      user: {},
      showInviteModal: false,
      showProjectDropdown: false,
      myProjects: [],
      selectedProject: null,
      // 单选项目（修复显示用）
      hasManualInput: false,
      customProjectName: "",
      inviteData: {
        talentCardId: 0,
        projectId: null,
        projectIds: [],
        projectRole: "",
        invitationMessage: "",
        contactInfo: "",
        hasManualInput: false
      },
      presetWechat: "your_wechat_id_here",
      isMySelf: false
      // 标记：是否是自己的卡片
    };
  },
  onLoad(options) {
    const cardId = options.cardId;
    if (!cardId) {
      common_vendor.index.showToast({ title: "参数错误", icon: "none" });
      setTimeout(() => common_vendor.index.navigateBack(), 1500);
      return;
    }
    this.inviteData.talentCardId = parseInt(cardId);
    this.loadUserDetail(cardId);
  },
  computed: {
    canSubmit() {
      const hasProject = this.selectedProject || this.hasManualInput && this.customProjectName.trim();
      return hasProject && this.inviteData.projectRole.trim();
    }
  },
  methods: {
    async loadUserDetail(cardId) {
      common_vendor.index.showLoading({ title: "加载中..." });
      try {
        this.checkIsMySelf(cardId);
        const res = await common_api_index.api.getTalentCardDetail(cardId);
        if (res && res.code === 200 && res.data) {
          this.user = {
            ...res.data,
            name: res.data.displayName || res.data.name,
            tags: res.data.skillTags ? res.data.skillTags.split(",").map((t) => t.trim()).filter((t) => t) : []
          };
          common_vendor.index.setNavigationBarTitle({ title: this.user.displayName || this.user.name || "人才详情" });
        }
      } catch (e) {
        common_vendor.index.__f__("error", "at pages/community/userprofile.vue:249", "详情接口错误：", e);
      } finally {
        common_vendor.index.hideLoading();
      }
    },
    // ======================
    // 判断是否是自己的卡片
    // ======================
    /*   async checkIsMySelf(cardId) {
          try {
            const myRes = await api.getMyTalentCard()
            if (myRes.code === 200 && myRes.data) {
              const myCardId = myRes.data.cardId
              this.isMySelf = (myCardId == cardId)
            }
          } catch (e) {
            this.isMySelf = false
          }
        },
    */
    checkIsMySelf(cardId) {
      const myCardId = common_vendor.index.getStorageSync("myCardId") || "";
      this.isMySelf = String(myCardId) === String(cardId);
    },
    async loadMyProjects() {
      common_vendor.index.showLoading({ title: "加载项目列表..." });
      try {
        const response = await common_api_index.api.getMyPublishedProjects({ page: 1, size: 100 });
        if (response.code === 200) {
          this.myProjects = response.data || [];
        }
      } catch (error) {
        common_vendor.index.__f__("error", "at pages/community/userprofile.vue:286", "加载项目失败", error);
      } finally {
        common_vendor.index.hideLoading();
      }
    },
    // ======================
    // 选择项目（单选，修复显示）
    // ======================
    selectProject(project) {
      this.selectedProject = project;
      this.inviteData.projectId = project.projectId;
      this.inviteData.projectIds = [project.projectId];
      this.hasManualInput = false;
      this.inviteData.hasManualInput = false;
      this.customProjectName = "";
      this.showProjectDropdown = false;
    },
    // 手动输入
    selectManualInput() {
      this.hasManualInput = true;
      this.inviteData.hasManualInput = true;
      this.selectedProject = null;
      this.inviteData.projectId = null;
      this.inviteData.projectIds = [];
      this.showProjectDropdown = false;
    },
    // 清空选择
    clearSelectedProject() {
      this.selectedProject = null;
      this.inviteData.projectId = null;
      this.inviteData.projectIds = [];
    },
    clearCustomProject() {
      this.hasManualInput = false;
      this.inviteData.hasManualInput = false;
      this.customProjectName = "";
    },
    toggleProjectDropdown() {
      this.showProjectDropdown = !this.showProjectDropdown;
    },
    async openInviteModal() {
      if (this.isMySelf)
        return;
      this.selectedProject = null;
      this.hasManualInput = false;
      this.customProjectName = "";
      this.inviteData = {
        talentCardId: this.inviteData.talentCardId,
        projectId: null,
        projectIds: [],
        projectRole: "",
        invitationMessage: "",
        contactInfo: "",
        hasManualInput: false
      };
      await this.loadMyProjects();
      this.showInviteModal = true;
    },
    closeInviteModal() {
      this.showInviteModal = false;
      this.showProjectDropdown = false;
    },
    fillWechat() {
      this.inviteData.contactInfo = this.presetWechat;
    },
    async confirmSendInvite() {
      if (!this.canSubmit) {
        common_vendor.index.showToast({ title: "请选择项目并填写角色", icon: "none" });
        return;
      }
      common_vendor.index.showLoading({ title: "发送中..." });
      const payload = {
        talentCardId: this.inviteData.talentCardId,
        projectRole: this.inviteData.projectRole,
        invitationMessage: this.inviteData.invitationMessage,
        contactInfo: this.inviteData.contactInfo,
        hasManualInput: this.hasManualInput
      };
      if (this.hasManualInput) {
        payload.customProjectName = this.customProjectName.trim();
      } else {
        payload.projectId = this.inviteData.projectId;
        payload.projectIds = this.inviteData.projectIds;
      }
      try {
        const res = await common_api_index.api.inviteTalent(payload);
        if (res.code === 200) {
          common_vendor.index.showToast({ title: "邀请成功", icon: "success" });
          this.closeInviteModal();
        } else {
          common_vendor.index.showToast({ title: res.message || "发送失败", icon: "none" });
        }
      } catch (err) {
        common_vendor.index.showToast({ title: "发送失败", icon: "none" });
      } finally {
        common_vendor.index.hideLoading();
      }
    },
    previewResume() {
      const path = this.user.resumeUrl;
      if (!path)
        return;
      if (/\.(jpg|jpeg|png|gif|bmp)$/i.test(path)) {
        common_vendor.index.previewImage({ urls: [path] });
      } else {
        common_vendor.index.openDocument({ filePath: path, fail: () => common_vendor.index.showToast({ title: "无法打开", icon: "none" }) });
      }
    },
    openLink(url) {
      if (!url)
        return;
      common_vendor.index.showToast({ title: "请在浏览器中打开", icon: "none" });
    }
  }
};
function _sfc_render(_ctx, _cache, $props, $setup, $data, $options) {
  return common_vendor.e({
    a: common_vendor.t($data.user.displayName || $data.user.name || "加载中..."),
    b: common_vendor.t($data.user.major),
    c: common_vendor.t($data.user.grade),
    d: common_vendor.f($data.user.tags, (t, i, i0) => {
      return {
        a: common_vendor.t(t),
        b: i
      };
    }),
    e: common_vendor.t($data.user.viewCount || 0),
    f: common_vendor.t($data.user.inviteCount || 0),
    g: $data.user.cardTitle
  }, $data.user.cardTitle ? {
    h: common_vendor.t($data.user.cardTitle)
  } : {}, {
    i: $data.user.selfStatement
  }, $data.user.selfStatement ? {
    j: common_vendor.t($data.user.selfStatement)
  } : {}, {
    k: $data.user.targetDirection
  }, $data.user.targetDirection ? {
    l: common_vendor.t($data.user.targetDirection)
  } : {}, {
    m: $data.user.expectedCompetition
  }, $data.user.expectedCompetition ? {
    n: common_vendor.t($data.user.expectedCompetition)
  } : {}, {
    o: $data.user.expectedRole
  }, $data.user.expectedRole ? {
    p: common_vendor.t($data.user.expectedRole)
  } : {}, {
    q: $data.user.githubUrl
  }, $data.user.githubUrl ? {
    r: common_vendor.t($data.user.githubUrl),
    s: common_vendor.o(($event) => $options.openLink($data.user.githubUrl), "ac")
  } : {}, {
    t: $data.user.portfolioUrl
  }, $data.user.portfolioUrl ? {
    v: common_vendor.t($data.user.portfolioUrl),
    w: common_vendor.o(($event) => $options.openLink($data.user.portfolioUrl), "53")
  } : {}, {
    x: $data.user.resumeUrl
  }, $data.user.resumeUrl ? {
    y: common_vendor.o((...args) => $options.previewResume && $options.previewResume(...args), "1c")
  } : {}, {
    z: !$data.isMySelf
  }, !$data.isMySelf ? {
    A: common_vendor.o((...args) => $options.openInviteModal && $options.openInviteModal(...args), "ae")
  } : {}, {
    B: $data.showInviteModal
  }, $data.showInviteModal ? common_vendor.e({
    C: common_vendor.o((...args) => $options.closeInviteModal && $options.closeInviteModal(...args), "4c"),
    D: !$data.selectedProject && !$data.hasManualInput
  }, !$data.selectedProject && !$data.hasManualInput ? {} : common_vendor.e({
    E: $data.selectedProject
  }, $data.selectedProject ? {
    F: common_vendor.t($data.selectedProject.name),
    G: common_vendor.o((...args) => $options.clearSelectedProject && $options.clearSelectedProject(...args), "a0")
  } : {}, {
    H: $data.hasManualInput
  }, $data.hasManualInput ? {
    I: common_vendor.t($data.customProjectName || "手动输入项目"),
    J: common_vendor.o((...args) => $options.clearCustomProject && $options.clearCustomProject(...args), "7f")
  } : {}), {
    K: $data.showProjectDropdown ? 1 : "",
    L: $data.showProjectDropdown
  }, $data.showProjectDropdown ? common_vendor.e({
    M: common_vendor.f($data.myProjects, (proj, k0, i0) => {
      return {
        a: common_vendor.t(proj.name),
        b: proj.projectId,
        c: common_vendor.o(($event) => $options.selectProject(proj), proj.projectId)
      };
    }),
    N: $data.myProjects.length
  }, $data.myProjects.length ? {} : {}, {
    O: common_vendor.o((...args) => $options.selectManualInput && $options.selectManualInput(...args), "ae")
  }) : {}, {
    P: common_vendor.o((...args) => $options.toggleProjectDropdown && $options.toggleProjectDropdown(...args), "f4"),
    Q: $data.hasManualInput
  }, $data.hasManualInput ? {
    R: common_vendor.o((...args) => _ctx.onCustomProjectBlur && _ctx.onCustomProjectBlur(...args), "d3"),
    S: $data.customProjectName,
    T: common_vendor.o(($event) => $data.customProjectName = $event.detail.value, "f6")
  } : {}, {
    U: $data.inviteData.projectRole,
    V: common_vendor.o(($event) => $data.inviteData.projectRole = $event.detail.value, "fc"),
    W: $data.inviteData.invitationMessage,
    X: common_vendor.o(($event) => $data.inviteData.invitationMessage = $event.detail.value, "fe"),
    Y: $data.inviteData.contactInfo,
    Z: common_vendor.o(($event) => $data.inviteData.contactInfo = $event.detail.value, "a7"),
    aa: common_vendor.o((...args) => $options.fillWechat && $options.fillWechat(...args), "cc"),
    ab: common_vendor.o((...args) => $options.closeInviteModal && $options.closeInviteModal(...args), "1c"),
    ac: common_vendor.o((...args) => $options.confirmSendInvite && $options.confirmSendInvite(...args), "ca"),
    ad: !$options.canSubmit,
    ae: common_vendor.o(() => {
    }, "8b"),
    af: common_vendor.o((...args) => $options.closeInviteModal && $options.closeInviteModal(...args), "46")
  }) : {});
}
const MiniProgramPage = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["render", _sfc_render], ["__scopeId", "data-v-7e26f787"]]);
wx.createPage(MiniProgramPage);
//# sourceMappingURL=../../../.sourcemap/mp-weixin/pages/community/userprofile.js.map
