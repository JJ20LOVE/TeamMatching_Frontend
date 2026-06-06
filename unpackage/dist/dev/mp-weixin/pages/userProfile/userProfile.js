"use strict";
const common_vendor = require("../../common/vendor.js");
const common_api_index = require("../../common/api/index.js");
const Avatar = () => "../../components/Avatar.js";
const Loading = () => "../../components/Loading.js";
const _sfc_main = {
  components: {
    Avatar,
    Loading
  },
  data() {
    return {
      userId: "",
      userInfo: {
        name: "",
        avatarUrl: ""
      },
      loading: false,
      publishedProjects: []
    };
  },
  computed: {
    displayName() {
      const n = (this.userInfo.name || "").trim();
      return n || "用户";
    },
    profileStats() {
      const list = this.publishedProjects;
      let recruiting = 0;
      let views = 0;
      for (let i = 0; i < list.length; i++) {
        const p = list[i] || {};
        if (Number(p.status) === 2)
          recruiting += 1;
        views += Number(p.viewCount) || 0;
      }
      return {
        total: list.length,
        recruiting,
        views
      };
    }
  },
  onLoad(options) {
    this.userId = String((options == null ? void 0 : options.userId) || "");
    const rawName = (options == null ? void 0 : options.userName) ? decodeURIComponent(options.userName) : "";
    const rawAvatar = (options == null ? void 0 : options.avatar) ? decodeURIComponent(options.avatar) : "";
    this.userInfo = {
      name: rawName,
      avatarUrl: rawAvatar
    };
    const title = rawName.trim() ? `${rawName.trim()}的主页` : "用户主页";
    common_vendor.index.setNavigationBarTitle({ title });
    this.fetchPublishedProjects();
  },
  methods: {
    statusText(status) {
      const m = { 0: "草拟", 1: "实施中", 2: "招募中", 3: "已完成", 4: "已终止" };
      const n = Number(status);
      return m[n] || "招募中";
    },
    statusTone(status) {
      const n = Number(status);
      if (n === 3 || n === 4)
        return "muted";
      if (n === 0)
        return "draft";
      if (n === 2)
        return "hot";
      return "blue";
    },
    formatRelease(iso) {
      if (iso == null || iso === "")
        return "";
      const d = new Date(iso);
      if (Number.isNaN(d.getTime())) {
        const s = String(iso);
        return s.length >= 10 ? s.slice(0, 10) : s;
      }
      const y = d.getFullYear();
      const m = `${d.getMonth() + 1}`.padStart(2, "0");
      const day = `${d.getDate()}`.padStart(2, "0");
      return `${y}-${m}-${day}`;
    },
    async fetchPublishedProjects() {
      var _a;
      this.loading = true;
      try {
        if (!this.userId) {
          this.publishedProjects = [];
          return;
        }
        const res = await common_api_index.api.getUserPublishedProjects(this.userId, { page: 1, size: 50 });
        const raw = Array.isArray(res == null ? void 0 : res.data) ? res.data : Array.isArray((_a = res == null ? void 0 : res.data) == null ? void 0 : _a.list) ? res.data.list : [];
        this.publishedProjects = raw;
      } catch (e) {
        common_vendor.index.__f__("error", "at pages/userProfile/userProfile.vue:176", "获取用户发布项目失败", e);
        common_vendor.index.showToast({ title: "加载失败", icon: "none" });
      } finally {
        this.loading = false;
      }
    },
    goProjectDetail(item) {
      if (!(item == null ? void 0 : item.projectId))
        return;
      common_vendor.index.navigateTo({
        url: `/pages/projectDetail/index?projectId=${item.projectId}`
      });
    }
  }
};
if (!Array) {
  const _component_Avatar = common_vendor.resolveComponent("Avatar");
  const _component_Loading = common_vendor.resolveComponent("Loading");
  (_component_Avatar + _component_Loading)();
}
function _sfc_render(_ctx, _cache, $props, $setup, $data, $options) {
  return common_vendor.e({
    a: common_vendor.p({
      src: $data.userInfo.avatarUrl,
      size: 88
    }),
    b: common_vendor.t($options.displayName),
    c: $options.profileStats.recruiting > 0
  }, $options.profileStats.recruiting > 0 ? {} : {}, {
    d: common_vendor.t($options.profileStats.total),
    e: common_vendor.t($options.profileStats.recruiting),
    f: common_vendor.t($options.profileStats.views),
    g: !$data.loading
  }, !$data.loading ? {
    h: common_vendor.t($data.publishedProjects.length)
  } : {}, {
    i: $data.loading
  }, $data.loading ? {
    j: common_vendor.p({
      show: "true",
      text: "加载项目…"
    })
  } : $data.publishedProjects.length === 0 ? {} : {
    l: common_vendor.f($data.publishedProjects, (item, index, i0) => {
      return common_vendor.e({
        a: common_vendor.t(item.name),
        b: common_vendor.t(item.belongTrack || "未分类"),
        c: common_vendor.t($options.statusText(item.status)),
        d: common_vendor.n("chip-" + $options.statusTone(item.status)),
        e: common_vendor.t(item.viewCount ?? 0),
        f: common_vendor.t(item.applyCount ?? 0),
        g: item.totalRoles != null && Number(item.totalRoles) > 0
      }, item.totalRoles != null && Number(item.totalRoles) > 0 ? {
        h: common_vendor.t(item.filledRoles ?? 0),
        i: common_vendor.t(item.totalRoles)
      } : {}, {
        j: $options.formatRelease(item.releaseTime)
      }, $options.formatRelease(item.releaseTime) ? {
        k: common_vendor.t($options.formatRelease(item.releaseTime))
      } : {}, {
        l: item.projectId || index,
        m: common_vendor.o(($event) => $options.goProjectDetail(item), item.projectId || index)
      });
    })
  }, {
    k: $data.publishedProjects.length === 0
  });
}
const MiniProgramPage = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["render", _sfc_render], ["__scopeId", "data-v-badd6e76"]]);
wx.createPage(MiniProgramPage);
//# sourceMappingURL=../../../.sourcemap/mp-weixin/pages/userProfile/userProfile.js.map
