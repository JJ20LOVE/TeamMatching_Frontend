"use strict";
const common_vendor = require("../../common/vendor.js");
const common_api_index = require("../../common/api/index.js");
const common_http_authRedirect = require("../../common/http/authRedirect.js");
const UserInfo = () => "../../components/user/UserInfo.js";
const SkillTags = () => "../../components/user/SkillTags.js";
const _sfc_main = {
  components: {
    UserInfo,
    SkillTags
  },
  data() {
    return {
      // 不用写死「演示用户」：未登录/会话失效时应为空，避免被误认为 mock
      userInfo: {
        name: "",
        grade: "",
        college: "",
        avatarUrl: ""
      },
      skills: [],
      showSkillModal: false,
      skillForm: {
        stack: "",
        experience: ""
      }
    };
  },
  async onShow() {
    var _a;
    const token = common_vendor.index.getStorageSync("access-token");
    if (!token) {
      this.applyGuestState();
      return;
    }
    const cached = common_vendor.index.getStorageSync("userInfo");
    if (cached && typeof cached === "object") {
      this.applyProfileToView(cached);
    }
    try {
      const res = await common_api_index.api.getUserProfile();
      if (res == null ? void 0 : res.data) {
        common_vendor.index.setStorageSync("userInfo", res.data);
        this.applyProfileToView(res.data);
      }
    } catch (e) {
      common_vendor.index.__f__("error", "at pages/user/index.vue:204", "个人中心拉取用户信息失败", e);
      this.applyGuestState();
      if (common_http_authRedirect.shouldTriggerReloginFromError(e)) {
        common_http_authRedirect.scheduleRelogin({ url: "/user/profile" }, (e == null ? void 0 : e.message) || ((_a = e == null ? void 0 : e.data) == null ? void 0 : _a.message));
      }
    }
  },
  methods: {
    applyGuestState() {
      this.userInfo = { name: "", grade: "", college: "", avatarUrl: "" };
      this.skills = [];
    },
    applyProfileToView(data) {
      var _a;
      if (!data)
        return;
      this.userInfo = {
        name: data.nickname || data.username || "未命名用户",
        grade: data.grade || "",
        college: data.major || "",
        avatarUrl: ((_a = data.avatarFile) == null ? void 0 : _a.fileUrl) || ""
      };
    },
    onUploadAvatar() {
      const token = common_vendor.index.getStorageSync("access-token");
      if (!token) {
        common_vendor.index.showToast({ title: "请先登录", icon: "none" });
        setTimeout(() => common_vendor.index.navigateTo({ url: "/pages/login/login" }), 300);
        return;
      }
      common_vendor.index.chooseImage({
        count: 1,
        sizeType: ["compressed"],
        sourceType: ["album", "camera"],
        success: async (chooseRes) => {
          var _a, _b;
          const filePath = (_a = chooseRes == null ? void 0 : chooseRes.tempFilePaths) == null ? void 0 : _a[0];
          if (!filePath)
            return;
          try {
            common_vendor.index.showLoading({ title: "上传中" });
            const uploadRes = await common_api_index.api.uploadFile({ filePath, targetType: 7, isTemp: false });
            const file = uploadRes == null ? void 0 : uploadRes.data;
            if (!(file == null ? void 0 : file.fileId)) {
              common_vendor.index.showToast({ title: "上传失败", icon: "none" });
              return;
            }
            await common_api_index.api.updateUserProfile({ avatarFileId: file.fileId });
            const res = await common_api_index.api.getUserProfile();
            if (res == null ? void 0 : res.data) {
              common_vendor.index.setStorageSync("userInfo", res.data);
              this.applyProfileToView(res.data);
              if (file.fileUrl && !this.userInfo.avatarUrl) {
                this.userInfo = { ...this.userInfo, avatarUrl: file.fileUrl };
              }
            } else {
              this.userInfo = { ...this.userInfo, avatarUrl: file.fileUrl || this.userInfo.avatarUrl };
            }
            common_vendor.index.showToast({ title: "头像已更新", icon: "success" });
          } catch (e) {
            common_vendor.index.__f__("error", "at pages/user/index.vue:266", "上传头像失败：", e);
            common_vendor.index.showToast({ title: ((_b = e == null ? void 0 : e.data) == null ? void 0 : _b.message) || (e == null ? void 0 : e.message) || "上传失败", icon: "none" });
          } finally {
            common_vendor.index.hideLoading();
          }
        },
        fail: () => {
        }
      });
    },
    goProfile() {
      common_vendor.index.navigateTo({
        url: "/pages/user/profile"
      });
    },
    goUserInfo() {
      common_vendor.index.navigateTo({ url: "/pages/user/info" });
    },
    goAuth() {
      common_vendor.index.navigateTo({ url: "/pages/user/auth" });
    },
    openAuthInfo() {
      this.goAuth();
    },
    openSkillModal() {
      this.skillForm.stack = "";
      this.skillForm.experience = "";
      this.showSkillModal = true;
    },
    closeSkillModal() {
      this.showSkillModal = false;
    },
    confirmAddSkill() {
      var _a, _b;
      const name = (_a = this.skillForm.stack) == null ? void 0 : _a.trim();
      const exp = (_b = this.skillForm.experience) == null ? void 0 : _b.trim();
      if (!name) {
        common_vendor.index.showToast({ title: "请填写技术栈", icon: "none" });
        return;
      }
      this.skills.push({
        name,
        exp
      });
      this.closeSkillModal();
    },
    goMyProjects(type) {
      common_vendor.index.navigateTo({
        url: `/pages/user/my-projects?type=${type}`
      });
    },
    goMyFavorites() {
      common_vendor.index.navigateTo({
        url: "/pages/user/my-favorites"
      });
    },
    goMyResume() {
      const token = common_vendor.index.getStorageSync("access-token");
      if (!token) {
        common_vendor.index.showToast({ title: "请先登录", icon: "none" });
        setTimeout(() => common_vendor.index.navigateTo({ url: "/pages/login/login" }), 300);
        return;
      }
      common_vendor.index.navigateTo({
        url: "/pages/user/resume"
      });
    },
    goSettings() {
      common_vendor.index.navigateTo({
        url: "/pages/settings/settings"
      });
    },
    goFeedback() {
      common_vendor.index.navigateTo({
        url: `/pages/user/feedback?userName=${encodeURIComponent(this.userInfo.name)}`
      });
    },
    // 查看技能详情
    onViewSkill({ skill, index }) {
      common_vendor.index.showModal({
        title: "技能详情",
        content: `技能：${skill.name}
经历：${skill.exp || "暂无填写"}`,
        showCancel: false
      });
    },
    // 删除技能
    onDeleteSkill(index) {
      common_vendor.index.showModal({
        title: "确认删除",
        content: "确定要删除该技能吗？",
        success: (res) => {
          if (res.confirm) {
            this.skills.splice(index, 1);
          }
        }
      });
    }
  }
};
if (!Array) {
  const _component_UserInfo = common_vendor.resolveComponent("UserInfo");
  const _component_SkillTags = common_vendor.resolveComponent("SkillTags");
  (_component_UserInfo + _component_SkillTags)();
}
function _sfc_render(_ctx, _cache, $props, $setup, $data, $options) {
  return common_vendor.e({
    a: common_vendor.o($options.onUploadAvatar, "1c"),
    b: common_vendor.o($options.goProfile, "42"),
    c: common_vendor.o($options.openAuthInfo, "a2"),
    d: common_vendor.p({
      ["user-info"]: $data.userInfo
    }),
    e: common_vendor.o(($event) => $options.goMyProjects("launched"), "b5"),
    f: common_vendor.o(($event) => $options.goMyProjects("joined"), "30"),
    g: common_vendor.o(($event) => $options.goMyProjects("draft"), "ba"),
    h: common_vendor.o((...args) => $options.goMyFavorites && $options.goMyFavorites(...args), "ac"),
    i: common_vendor.o((...args) => $options.goMyResume && $options.goMyResume(...args), "fe"),
    j: common_vendor.o($options.openSkillModal, "90"),
    k: common_vendor.o($options.onViewSkill, "b6"),
    l: common_vendor.o($options.onDeleteSkill, "02"),
    m: common_vendor.p({
      title: "技能标签",
      skills: $data.skills
    }),
    n: common_vendor.o((...args) => $options.goUserInfo && $options.goUserInfo(...args), "4f"),
    o: common_vendor.o((...args) => $options.goAuth && $options.goAuth(...args), "e5"),
    p: common_vendor.o((...args) => $options.goSettings && $options.goSettings(...args), "33"),
    q: common_vendor.o((...args) => $options.goFeedback && $options.goFeedback(...args), "3b"),
    r: $data.showSkillModal
  }, $data.showSkillModal ? {
    s: common_vendor.o((...args) => $options.closeSkillModal && $options.closeSkillModal(...args), "a1"),
    t: $data.skillForm.stack,
    v: common_vendor.o(($event) => $data.skillForm.stack = $event.detail.value, "76"),
    w: $data.skillForm.experience,
    x: common_vendor.o(($event) => $data.skillForm.experience = $event.detail.value, "12"),
    y: common_vendor.o((...args) => $options.closeSkillModal && $options.closeSkillModal(...args), "d3"),
    z: common_vendor.o((...args) => $options.confirmAddSkill && $options.confirmAddSkill(...args), "57"),
    A: common_vendor.o(() => {
    }, "91"),
    B: common_vendor.o((...args) => $options.closeSkillModal && $options.closeSkillModal(...args), "ae")
  } : {});
}
const MiniProgramPage = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["render", _sfc_render]]);
wx.createPage(MiniProgramPage);
//# sourceMappingURL=../../../.sourcemap/mp-weixin/pages/user/index.js.map
