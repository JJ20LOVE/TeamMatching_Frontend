"use strict";
const common_vendor = require("../../common/vendor.js");
const common_api_index = require("../../common/api/index.js");
const ProjectCard = () => "../../components/ProjectCard.js";
const Loading = () => "../../components/Loading.js";
const _sfc_main = {
  components: { ProjectCard, Loading },
  data() {
    return {
      loading: false,
      rawList: [],
      page: 1,
      pageSize: 10,
      finished: false,
      isNavigating: false
    };
  },
  computed: {
    displayList() {
      return this.rawList.map((item) => this.mapToCard(item));
    }
  },
  onShow() {
    this.reload();
  },
  onReachBottom() {
    this.loadMore();
  },
  methods: {
    mapProjectStatusForCard(status) {
      const n = Number(status);
      if (!Number.isFinite(n)) {
        return { text: "招募中", class: "status-recruiting" };
      }
      if (n === 3 || n === 4) {
        return { text: "已结束", class: "status-ended" };
      }
      if (n === 0) {
        return { text: "草拟", class: "status-draft" };
      }
      if (n === 1) {
        return { text: "实施中", class: "status-recruiting" };
      }
      if (n === 2) {
        return { text: "招募中", class: "status-recruiting" };
      }
      return { text: "招募中", class: "status-recruiting" };
    },
    isListItemAnonymous(item) {
      const v = item == null ? void 0 : item.isAnonymous;
      return v === true || v === 1 || v === "1" || v === "true";
    },
    mapFounderForListItem(item) {
      var _a;
      if (this.isListItemAnonymous(item)) {
        return "匿名用户";
      }
      return ((_a = item.publisherInfo) == null ? void 0 : _a.nickname) || "匿名";
    },
    mapToCard(item) {
      const st = this.mapProjectStatusForCard(item.status);
      const tagsStr = item.tags != null ? String(item.tags) : "";
      const tags = tagsStr ? tagsStr.split(/[,，、]/).map((t) => t.trim()).filter(Boolean) : [];
      return {
        id: item.projectId,
        name: item.name,
        desc: item.projectIntro || "",
        category: item.belongTrack === "大创" ? "innovation" : "internet+",
        tags,
        founder: this.mapFounderForListItem(item),
        status: st.text,
        statusClass: st.class,
        deadline: item.deadlineRecruit ? String(item.deadlineRecruit).slice(5, 10) : "",
        submitTime: item.releaseTime || "—",
        grade: item.grade || "不限",
        competition: item.competition || "其他",
        techStack: item.techStack ? String(item.techStack).split(",") : []
      };
    },
    normalizeListResponse(res) {
      const d = res == null ? void 0 : res.data;
      if (Array.isArray(d))
        return d;
      if (d && Array.isArray(d.list))
        return d.list;
      if (d && Array.isArray(d.records))
        return d.records;
      return [];
    },
    async reload() {
      const token = common_vendor.index.getStorageSync("access-token");
      if (!token) {
        this.rawList = [];
        common_vendor.index.showToast({ title: "请先登录", icon: "none" });
        setTimeout(() => common_vendor.index.navigateTo({ url: "/pages/login/login" }), 300);
        return;
      }
      this.page = 1;
      this.finished = false;
      this.rawList = [];
      await this.fetchPage(true);
    },
    async loadMore() {
      if (this.finished || this.loading)
        return;
      await this.fetchPage(false);
    },
    async fetchPage(isFirst) {
      var _a;
      this.loading = true;
      try {
        const res = await common_api_index.api.getMyFavoriteProjects({
          page: this.page,
          size: this.pageSize
        });
        const chunk = this.normalizeListResponse(res);
        if (isFirst) {
          this.rawList = chunk;
        } else {
          this.rawList = [...this.rawList, ...chunk];
        }
        if (chunk.length < this.pageSize) {
          this.finished = true;
        } else {
          this.page += 1;
        }
      } catch (e) {
        common_vendor.index.__f__("error", "at pages/user/my-favorites.vue:149", e);
        if (isFirst) {
          this.rawList = [];
        }
        common_vendor.index.showToast({
          title: ((_a = e == null ? void 0 : e.data) == null ? void 0 : _a.message) || (e == null ? void 0 : e.message) || "获取收藏失败",
          icon: "none"
        });
        this.finished = true;
      } finally {
        this.loading = false;
      }
    },
    goProjectDetail(project) {
      if (this.isNavigating || !(project == null ? void 0 : project.id))
        return;
      this.isNavigating = true;
      common_vendor.index.navigateTo({
        url: `/pages/projectDetail/index?projectId=${project.id}`,
        complete: () => {
          setTimeout(() => {
            this.isNavigating = false;
          }, 400);
        }
      });
    }
  }
};
if (!Array) {
  const _component_Loading = common_vendor.resolveComponent("Loading");
  const _component_ProjectCard = common_vendor.resolveComponent("ProjectCard");
  (_component_Loading + _component_ProjectCard)();
}
function _sfc_render(_ctx, _cache, $props, $setup, $data, $options) {
  return common_vendor.e({
    a: $data.loading && $options.displayList.length === 0
  }, $data.loading && $options.displayList.length === 0 ? {
    b: common_vendor.p({
      show: "true",
      text: "加载收藏…"
    })
  } : common_vendor.e({
    c: $options.displayList.length === 0 && !$data.loading
  }, $options.displayList.length === 0 && !$data.loading ? {} : {}, {
    d: common_vendor.f($options.displayList, (project, index, i0) => {
      return {
        a: project.id || index,
        b: common_vendor.o(($event) => $options.goProjectDetail(project), project.id || index),
        c: "ea601e4e-1-" + i0,
        d: common_vendor.p({
          project
        })
      };
    }),
    e: $data.loading && $options.displayList.length > 0
  }, $data.loading && $options.displayList.length > 0 ? {} : $data.finished && $options.displayList.length > 0 ? {} : {}, {
    f: $data.finished && $options.displayList.length > 0
  }));
}
const MiniProgramPage = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["render", _sfc_render], ["__scopeId", "data-v-ea601e4e"]]);
wx.createPage(MiniProgramPage);
//# sourceMappingURL=../../../.sourcemap/mp-weixin/pages/user/my-favorites.js.map
