"use strict";
const common_vendor = require("../../../common/vendor.js");
const common_api_index = require("../../../common/api/index.js");
const _sfc_main = {
  data() {
    return {
      projectId: null,
      inviteInfo: {
        id: "",
        avatar: "",
        name: "沟通对象",
        role: "",
        projectName: "项目",
        projectDesc: "",
        inviteTime: "",
        inviteDesc: "",
        projectId: null,
        contactInfo: ""
      }
    };
  },
  async onLoad(options) {
    common_vendor.index.__f__("log", "at pages/message/invite/inviteDetail.vue:55", "邀请详情页接收参数:", options);
    if (options == null ? void 0 : options.projectId) {
      this.projectId = Number(options.projectId) || null;
      common_vendor.index.__f__("log", "at pages/message/invite/inviteDetail.vue:60", "从URL获取到 projectId:", this.projectId);
    }
    if (options == null ? void 0 : options.payload) {
      this.parsePayload(options.payload);
    }
    if (this.projectId) {
      await this.fetchInviteDetail();
    } else {
      common_vendor.index.__f__("warn", "at pages/message/invite/inviteDetail.vue:72", "缺少 projectId，无法加载详情");
      common_vendor.index.showToast({ title: "缺少项目ID", icon: "none" });
    }
  },
  methods: {
    parsePayload(payload) {
      if (!payload)
        return;
      try {
        const item = JSON.parse(decodeURIComponent(payload));
        common_vendor.index.__f__("log", "at pages/message/invite/inviteDetail.vue:81", "解析 payload 数据:", item);
        if (item.projectId) {
          this.inviteInfo.projectId = item.projectId;
        }
        this.inviteInfo = {
          ...this.inviteInfo,
          id: (item == null ? void 0 : item.id) || "",
          avatar: (item == null ? void 0 : item.avatar) || "",
          name: (item == null ? void 0 : item.name) || (item == null ? void 0 : item.nickname) || "沟通对象",
          role: (item == null ? void 0 : item.role) || "申请/邀请相关用户",
          projectName: (item == null ? void 0 : item.projectName) || (item == null ? void 0 : item.name) || this.inviteInfo.projectName,
          inviteTime: (item == null ? void 0 : item.time) || (item == null ? void 0 : item.createTime) || "",
          inviteDesc: (item == null ? void 0 : item.content) || "",
          contactInfo: (item == null ? void 0 : item.contactInfo) || ""
        };
      } catch (e) {
        common_vendor.index.__f__("warn", "at pages/message/invite/inviteDetail.vue:100", "解析详情参数失败", e);
      }
    },
    async fetchInviteDetail() {
      if (!this.projectId)
        return;
      common_vendor.index.showLoading({ title: "加载中..." });
      try {
        const res = await common_api_index.api.getProjectDetail(this.projectId);
        common_vendor.index.__f__("log", "at pages/message/invite/inviteDetail.vue:109", "项目详情接口返回:", res);
        if ((res == null ? void 0 : res.code) === 200 && (res == null ? void 0 : res.data)) {
          const data = res.data;
          this.inviteInfo = {
            ...this.inviteInfo,
            projectName: data.name || this.inviteInfo.projectName,
            projectDesc: data.projectIntro || data.projectFeatures || "暂无项目介绍",
            inviteTime: data.releaseTime || this.inviteInfo.inviteTime
          };
        } else {
          common_vendor.index.__f__("warn", "at pages/message/invite/inviteDetail.vue:120", "项目详情获取失败:", res == null ? void 0 : res.message);
        }
      } catch (e) {
        common_vendor.index.__f__("error", "at pages/message/invite/inviteDetail.vue:123", "获取项目详情失败", e);
        common_vendor.index.showToast({ title: "加载失败", icon: "none" });
      } finally {
        common_vendor.index.hideLoading();
      }
    },
    /*
       goProjectDetail() {
      alert("我被点击了！")
      this.projectId = this.inviteInfo.id || "";
      uni.__f__('log','at pages/message/invite/inviteDetail.vue:133','当前项目ID：',this.projectId)
         if (!this.projectId) {
           uni.showToast({ title: '缺少项目ID', icon: 'none' })
           return
         }
         uni.navigateTo({
           url: `/pages/projectDetail/index?projectId=${encodeURIComponent(this.projectId)}`
         })
       }
    */
    goProjectDetail() {
      const targetProjectId = this.projectId || this.inviteInfo.projectId;
      common_vendor.index.__f__("log", "at pages/message/invite/inviteDetail.vue:147", "当前项目ID：", targetProjectId);
      if (!targetProjectId) {
        common_vendor.index.showToast({ title: "缺少项目ID", icon: "none" });
        return;
      }
      common_vendor.index.navigateTo({
        url: `/pages/projectDetail/index?projectId=${encodeURIComponent(targetProjectId)}`
      });
    }
  }
};
if (!Array) {
  const _component_Avatar = common_vendor.resolveComponent("Avatar");
  _component_Avatar();
}
function _sfc_render(_ctx, _cache, $props, $setup, $data, $options) {
  return common_vendor.e({
    a: common_vendor.p({
      src: $data.inviteInfo.avatar,
      size: "60"
    }),
    b: common_vendor.t($data.inviteInfo.name),
    c: common_vendor.t($data.inviteInfo.role || "沟通对象"),
    d: $data.inviteInfo.contactInfo
  }, $data.inviteInfo.contactInfo ? {
    e: common_vendor.t($data.inviteInfo.contactInfo)
  } : {}, {
    f: common_vendor.t($data.inviteInfo.projectName),
    g: common_vendor.t($data.inviteInfo.projectDesc),
    h: common_vendor.t($data.inviteInfo.inviteTime || "--"),
    i: common_vendor.t($data.inviteInfo.inviteDesc || "暂无说明"),
    j: common_vendor.o((...args) => $options.goProjectDetail && $options.goProjectDetail(...args), "36")
  });
}
const MiniProgramPage = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["render", _sfc_render], ["__scopeId", "data-v-6ff082f0"]]);
wx.createPage(MiniProgramPage);
//# sourceMappingURL=../../../../.sourcemap/mp-weixin/pages/message/invite/inviteDetail.js.map
