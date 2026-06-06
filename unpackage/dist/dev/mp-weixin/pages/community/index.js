"use strict";
const common_vendor = require("../../common/vendor.js");
const common_api_index = require("../../common/api/index.js");
const _sfc_main = {
  data() {
    return {
      searchKeyword: "",
      searchResultCount: 0,
      showSearchModal: false,
      showAddModal: false,
      hasMyCard: false,
      resumeFileName: "",
      form: {
        status: 1,
        displayName: "",
        cardTitle: "",
        targetDirection: "",
        expectedCompetition: "",
        expectedRole: "",
        selfStatement: "",
        tags: [],
        // 前端用数组
        githubUrl: "",
        // 暂未对接上传接口
        resumeFileId: null,
        portfolioFileId: null
      },
      allTags: ["前端", "后端", "产品", "AI", "Java", "Vue", "小程序", "设计"],
      talentList: []
    };
  },
  computed: {
    filteredList() {
      if (!this.searchKeyword)
        return this.talentList;
      const k = this.searchKeyword.toLowerCase();
      return this.talentList.filter(
        (item) => item.displayName && item.displayName.toLowerCase().includes(k) || item.skillTags && item.skillTags.toLowerCase().includes(k)
      );
    }
  },
  onLoad() {
    common_vendor.index.__f__("log", "at pages/community/index.vue:179", "========== onLoad 执行 ==========");
    this.loadTalentList();
    const my = common_vendor.index.getStorageSync("myCard");
    if (my && my.cardId && !common_vendor.index.getStorageSync("myCardId")) {
      common_vendor.index.setStorageSync("myCardId", my.cardId);
      this.hasMyCard = true;
    } else if (common_vendor.index.getStorageSync("myCardId")) {
      this.hasMyCard = true;
    }
  },
  methods: {
    // 获取人才卡片列表
    async loadTalentList() {
      common_vendor.index.__f__("log", "at pages/community/index.vue:194", "=== 加载人才列表 ===");
      try {
        const res = await common_api_index.api.getTalentList({
          page: 1,
          size: 10
        });
        common_vendor.index.__f__("log", "at pages/community/index.vue:201", "接口原始返回 res:", res);
        let list = [];
        if (res && res.code === 200 && res.data && Array.isArray(res.data.records)) {
          list = res.data.records;
        } else {
          common_vendor.index.__f__("warn", "at pages/community/index.vue:209", "接口返回格式不匹配，使用空数组兜底", res);
          list = [];
        }
        common_vendor.index.__f__("log", "at pages/community/index.vue:213", "拿到的卡片数组 list:", list);
        this.talentList = list.map((item) => ({
          ...item,
          tags: item.skillTags ? item.skillTags.split(",").map((t) => t.trim()).filter((t) => t) : []
        }));
        common_vendor.index.__f__("log", "at pages/community/index.vue:221", "最终渲染用的 talentList:", this.talentList);
      } catch (e) {
        common_vendor.index.__f__("error", "at pages/community/index.vue:224", "列表错误:", e);
        common_vendor.index.showToast({ title: "加载失败", icon: "none" });
      }
    },
    // 调用接口获取我的人才卡片
    async loadMyTalentCard() {
      try {
        const res = await common_api_index.api.getMyTalentCard();
        common_vendor.index.__f__("log", "at pages/community/index.vue:233", "我的人才卡片接口返回：", res);
        if (res && res.code === 200 && res.data) {
          this.hasMyCard = true;
          common_vendor.index.setStorageSync("myCardId", res.data.cardId);
          common_vendor.index.setStorageSync("myCard", res.data);
          this.form = {
            ...this.form,
            // 保留默认值
            ...res.data,
            // 把 skillTags 字符串转成数组
            tags: res.data.skillTags ? res.data.skillTags.split(",").map((t) => t.trim()).filter((t) => t) : []
          };
        } else {
          common_vendor.index.removeStorageSync("myCardId");
          common_vendor.index.removeStorageSync("myCard");
          this.hasMyCard = false;
          this.resetForm();
        }
      } catch (e) {
        common_vendor.index.__f__("error", "at pages/community/index.vue:258", "获取我的卡片失败（可能还没有创建）", e);
        common_vendor.index.removeStorageSync("myCardId");
        common_vendor.index.removeStorageSync("myCard");
        this.hasMyCard = false;
      }
    },
    // 新增：重置表单
    resetForm() {
      this.form = {
        status: 1,
        displayName: "",
        cardTitle: "",
        targetDirection: "",
        expectedCompetition: "",
        expectedRole: "",
        selfStatement: "",
        tags: [],
        githubUrl: "",
        resumeFileId: null,
        portfolioFileId: null
      };
      this.resumeFileName = "";
    },
    // 修改：打开弹窗时，先获取我的卡片数据
    async openAddModal() {
      this.resetForm();
      if (this.hasMyCard) {
        await this.loadMyTalentCard();
      }
      this.showAddModal = true;
    },
    showSearchPanel() {
      common_vendor.index.__f__("log", "at pages/community/index.vue:298", "触发搜索面板");
    },
    closeSearchModal() {
      this.showSearchModal = false;
      if (this.searchKeyword) {
        this.searchKeyword = "";
        this.searchResultCount = 0;
        this.loadTalentList();
      }
    },
    clearSearch() {
      this.searchKeyword = "";
      this.searchResultCount = 0;
    },
    async onSearch() {
      if (!this.searchKeyword.trim()) {
        common_vendor.index.showToast({ title: "请输入搜索关键词", icon: "none" });
        return;
      }
      common_vendor.index.showLoading({ title: "搜索中..." });
      try {
        const res = await common_api_index.api.globalSearch({
          keyword: this.searchKeyword.trim(),
          type: "talent",
          page: 1,
          size: 50
        });
        if (res && res.code === 200 && res.data) {
          const talents = res.data.talents || [];
          this.talentList = talents.map((item) => ({
            ...item,
            tags: item.skillTags ? item.skillTags.split(",").map((t) => t.trim()).filter((t) => t) : []
          }));
          this.searchResultCount = talents.length;
          this.showSearchModal = false;
          if (talents.length === 0) {
            common_vendor.index.showToast({ title: "未找到相关人才", icon: "none" });
          }
        } else {
          common_vendor.index.showToast({ title: "搜索失败", icon: "none" });
        }
      } catch (e) {
        common_vendor.index.__f__("error", "at pages/community/index.vue:345", "搜索失败:", e);
        common_vendor.index.showToast({ title: "搜索失败，请重试", icon: "none" });
      } finally {
        common_vendor.index.hideLoading();
      }
    },
    async onReset() {
      this.searchKeyword = "";
      this.searchResultCount = 0;
      await this.loadTalentList();
      common_vendor.index.showToast({ title: "已重置", icon: "success" });
    },
    closeAddModal() {
      this.showAddModal = false;
    },
    toggleTag(tag) {
      const i = this.form.tags.indexOf(tag);
      i > -1 ? this.form.tags.splice(i, 1) : this.form.tags.push(tag);
    },
    uploadResume() {
      common_vendor.index.chooseMessageFile({
        count: 1,
        type: "all",
        // 允许选择所有文件
        success: (res) => {
          const file = res.tempFiles[0];
          this.handleFileResult(file.path, file.name);
        },
        fail: () => {
          this.fallbackToImagePicker();
        }
      });
    },
    // 新增：删除文件的方法
    removeResume(e) {
      e.stopPropagation();
      this.form.resume = "";
      this.resumeFileName = "";
      common_vendor.index.showToast({ title: "已取消上传", icon: "none" });
    },
    // 备选方案：专门用于选择图片（兼容所有平台）
    fallbackToImagePicker() {
      common_vendor.index.chooseImage({
        count: 1,
        sizeType: ["original", "compressed"],
        sourceType: ["album", "camera"],
        success: (res) => {
          const path = res.tempFilePaths[0];
          this.handleFileResult(path, "图片文件");
        }
      });
    },
    // 统一处理结果的方法
    handleFileResult(path, name) {
      if (path) {
        this.form.resume = path;
        common_vendor.index.showToast({
          title: "已选择: " + name,
          icon: "none",
          // 使用 none 避免文字过长被截断
          duration: 2e3
        });
      }
    },
    /*
       submitCard() {
         const { name, major, grade, tags, intro } = this.form
         if (!name || !major || !grade || !tags.length || !intro) {
           uni.showToast({ title: '请填必填项', icon: 'none' })
           return
         }
         const myCard = { ...this.form, cardId: 999, displayName: name }
         uni.setStorageSync('myCard', myCard)
         // 移除已有的个人卡片
         const idx = this.talentList.findIndex(i => i.cardId === 999)
         if (idx > -1) this.talentList.splice(idx, 1)
         this.talentList.unshift({ ...myCard })
         this.hasMyCard = true
         this.closeAddModal()
         uni.showToast({ title: '保存成功', icon: 'success' })
       },
    */
    async submitCard() {
      if (!this.form.cardTitle || !this.form.targetDirection || !this.form.expectedCompetition || !this.form.expectedRole) {
        common_vendor.index.showToast({
          title: "请填写所有必填项",
          icon: "none"
        });
        return;
      }
      common_vendor.index.showLoading({ title: "保存中..." });
      try {
        const payload = {
          status: this.form.status,
          cardTitle: this.form.cardTitle,
          targetDirection: this.form.targetDirection,
          expectedCompetition: this.form.expectedCompetition,
          expectedRole: this.form.expectedRole,
          // 选填项
          displayName: this.form.displayName || "",
          selfStatement: this.form.selfStatement || "",
          skillTags: this.form.tags && this.form.tags.length > 0 ? this.form.tags.join(",") : "",
          githubUrl: this.form.githubUrl || ""
          // resumeFileId 和 portfolioFileId 暂未对接上传接口，先不传
        };
        common_vendor.index.__f__("log", "at pages/community/index.vue:493", "保存人才卡片最终 payload：", payload);
        const res = await common_api_index.api.upsertTalentCard(payload);
        common_vendor.index.__f__("log", "at pages/community/index.vue:497", "保存人才卡片接口返回：", res);
        if (res.code === 200) {
          common_vendor.index.showToast({
            title: "保存成功",
            icon: "success"
          });
          this.hasMyCard = true;
          this.closeAddModal();
          await this.loadMyTalentCard();
          await this.loadTalentList();
        } else {
          common_vendor.index.showToast({
            title: res.message || "保存失败",
            icon: "none"
          });
        }
      } catch (error) {
        common_vendor.index.__f__("error", "at pages/community/index.vue:522", "保存人才卡片请求失败:", error);
        common_vendor.index.showToast({
          title: "网络错误或请求失败",
          icon: "none"
        });
      } finally {
        common_vendor.index.hideLoading();
      }
    },
    goUserProfile(item) {
      try {
        common_vendor.index.navigateTo({
          url: `/pages/community/userprofile?cardId=${item.cardId}`
        });
      } catch (e) {
        common_vendor.index.showToast({ title: "跳转失败", icon: "none" });
      }
    }
  }
};
function _sfc_render(_ctx, _cache, $props, $setup, $data, $options) {
  return common_vendor.e({
    a: common_vendor.o((...args) => $options.onSearch && $options.onSearch(...args), "b5"),
    b: common_vendor.o((...args) => $options.showSearchPanel && $options.showSearchPanel(...args), "18"),
    c: $data.searchKeyword,
    d: common_vendor.o(($event) => $data.searchKeyword = $event.detail.value, "85"),
    e: $data.searchKeyword
  }, $data.searchKeyword ? {
    f: common_vendor.o((...args) => $options.clearSearch && $options.clearSearch(...args), "77")
  } : {}, {
    g: common_vendor.o((...args) => $options.onSearch && $options.onSearch(...args), "c8"),
    h: $data.searchKeyword || $data.searchResultCount > 0
  }, $data.searchKeyword || $data.searchResultCount > 0 ? {
    i: common_vendor.o((...args) => $options.onReset && $options.onReset(...args), "42")
  } : {}, {
    j: $data.searchResultCount > 0
  }, $data.searchResultCount > 0 ? {
    k: common_vendor.t($data.searchResultCount)
  } : {}, {
    l: common_vendor.f($options.filteredList, (item, index, i0) => {
      return common_vendor.e({
        a: item.avatar
      }, item.avatar ? {
        b: item.avatar
      } : {}, {
        c: common_vendor.t(item.displayName || "匿名用户"),
        d: common_vendor.t(item.major),
        e: common_vendor.t(item.grade),
        f: common_vendor.f(item.tags, (tag, i, i1) => {
          return {
            a: common_vendor.t(tag),
            b: i
          };
        }),
        g: index,
        h: common_vendor.o(($event) => $options.goUserProfile(item), index)
      });
    }),
    m: common_vendor.t($data.hasMyCard ? "编辑我的卡片" : "添加我的卡片"),
    n: common_vendor.o((...args) => $options.openAddModal && $options.openAddModal(...args), "6d"),
    o: $data.showAddModal
  }, $data.showAddModal ? common_vendor.e({
    p: common_vendor.o((...args) => $options.closeAddModal && $options.closeAddModal(...args), "44"),
    q: common_vendor.t($data.hasMyCard ? "编辑我的卡片" : "添加我的卡片"),
    r: common_vendor.o((...args) => $options.submitCard && $options.submitCard(...args), "94"),
    s: $data.form.displayName,
    t: common_vendor.o(($event) => $data.form.displayName = $event.detail.value, "65"),
    v: $data.form.cardTitle,
    w: common_vendor.o(($event) => $data.form.cardTitle = $event.detail.value, "17"),
    x: $data.form.targetDirection,
    y: common_vendor.o(($event) => $data.form.targetDirection = $event.detail.value, "55"),
    z: $data.form.expectedCompetition,
    A: common_vendor.o(($event) => $data.form.expectedCompetition = $event.detail.value, "3b"),
    B: $data.form.expectedRole,
    C: common_vendor.o(($event) => $data.form.expectedRole = $event.detail.value, "1c"),
    D: $data.form.selfStatement,
    E: common_vendor.o(($event) => $data.form.selfStatement = $event.detail.value, "c1"),
    F: common_vendor.f($data.allTags, (t, k0, i0) => {
      return {
        a: common_vendor.t(t),
        b: $data.form.tags.includes(t) ? 1 : "",
        c: t,
        d: common_vendor.o(($event) => $options.toggleTag(t), t)
      };
    }),
    G: $data.form.githubUrl,
    H: common_vendor.o(($event) => $data.form.githubUrl = $event.detail.value, "cd"),
    I: !$data.resumeFileName
  }, !$data.resumeFileName ? {} : {
    J: common_vendor.t($data.resumeFileName),
    K: common_vendor.o((...args) => $options.removeResume && $options.removeResume(...args), "4c")
  }, {
    L: common_vendor.o((...args) => $options.uploadResume && $options.uploadResume(...args), "a3"),
    M: common_vendor.o((...args) => $options.closeAddModal && $options.closeAddModal(...args), "8f")
  }) : {});
}
const MiniProgramPage = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["render", _sfc_render], ["__scopeId", "data-v-35ff9bcb"]]);
wx.createPage(MiniProgramPage);
//# sourceMappingURL=../../../.sourcemap/mp-weixin/pages/community/index.js.map
