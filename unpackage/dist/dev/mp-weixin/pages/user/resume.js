"use strict";
const common_vendor = require("../../common/vendor.js");
const common_api_index = require("../../common/api/index.js");
const _sfc_main = {
  data() {
    return {
      resumeList: [],
      resumeLoading: false,
      resumeUploading: false
    };
  },
  computed: {
    resumeToolbarTitle() {
      if (this.resumeLoading)
        return "同步中…";
      const n = this.resumeList.length;
      if (n === 0)
        return "PDF / Word · 投递时可复用";
      return `共 ${n} 份 · 默认复用最新一份`;
    }
  },
  async onShow() {
    const token = common_vendor.index.getStorageSync("access-token");
    if (!token) {
      this.resumeList = [];
      return;
    }
    try {
      await this.loadResumeList();
    } catch (e) {
      common_vendor.index.__f__("error", "at pages/user/resume.vue:69", "简历列表加载失败", e);
    }
  },
  methods: {
    normalizeUploadedFiles(res) {
      const d = res == null ? void 0 : res.data;
      if (Array.isArray(d))
        return d;
      if (d && Array.isArray(d.list))
        return d.list;
      if (d && Array.isArray(d.records))
        return d.records;
      return [];
    },
    syncApplyResumeCache(list) {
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
    async loadResumeList() {
      const token = common_vendor.index.getStorageSync("access-token");
      if (!token) {
        this.resumeList = [];
        return;
      }
      this.resumeLoading = true;
      try {
        const res = await common_api_index.api.getMyUploadedFiles({ targetType: 1, page: 1, size: 50 });
        const arr = this.normalizeUploadedFiles(res);
        this.resumeList = arr;
        this.syncApplyResumeCache(arr);
      } catch (e) {
        common_vendor.index.__f__("error", "at pages/user/resume.vue:107", "加载简历列表失败", e);
        this.resumeList = [];
      } finally {
        this.resumeLoading = false;
      }
    },
    async pickResumeFilePath() {
      return new Promise((resolve, reject) => {
        if (typeof common_vendor.index.chooseMessageFile === "function") {
          common_vendor.index.chooseMessageFile({
            count: 1,
            type: "file",
            success: (res) => {
              var _a;
              const f = (_a = res == null ? void 0 : res.tempFiles) == null ? void 0 : _a[0];
              resolve((f == null ? void 0 : f.path) || (f == null ? void 0 : f.tempFilePath) || "");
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
          success: (r) => {
            var _a;
            return resolve(((_a = r == null ? void 0 : r.tempFilePaths) == null ? void 0 : _a[0]) || "");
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
    async onUploadResume() {
      var _a;
      const token = common_vendor.index.getStorageSync("access-token");
      if (!token) {
        common_vendor.index.showToast({ title: "请先登录", icon: "none" });
        setTimeout(() => common_vendor.index.navigateTo({ url: "/pages/login/login" }), 300);
        return;
      }
      if (this.resumeUploading)
        return;
      try {
        const filePath = await this.pickResumeFilePath();
        if (!filePath)
          return;
        this.resumeUploading = true;
        common_vendor.index.showLoading({ title: "上传中…" });
        const uploadRes = await common_api_index.api.uploadFile({ filePath, targetType: 1, isTemp: false });
        const file = uploadRes == null ? void 0 : uploadRes.data;
        if (!(file == null ? void 0 : file.fileId)) {
          common_vendor.index.showToast({ title: "上传失败", icon: "none" });
          return;
        }
        await this.loadResumeList();
        common_vendor.index.showToast({ title: "上传成功", icon: "success" });
      } catch (e) {
        common_vendor.index.__f__("error", "at pages/user/resume.vue:166", e);
        common_vendor.index.showToast({ title: ((_a = e == null ? void 0 : e.data) == null ? void 0 : _a.message) || (e == null ? void 0 : e.message) || "上传失败", icon: "none" });
      } finally {
        this.resumeUploading = false;
        common_vendor.index.hideLoading();
      }
    },
    formatResumeTime(iso) {
      if (!iso)
        return "";
      const d = new Date(iso);
      if (Number.isNaN(d.getTime()))
        return String(iso).slice(0, 10);
      const y = d.getFullYear();
      const m = `${d.getMonth() + 1}`.padStart(2, "0");
      const day = `${d.getDate()}`.padStart(2, "0");
      return `${y}-${m}-${day}`;
    },
    formatResumeSize(n) {
      const v = Number(n);
      if (!Number.isFinite(v) || v <= 0)
        return "";
      if (v < 1024)
        return `${v} B`;
      if (v < 1024 * 1024)
        return `${(v / 1024).toFixed(1)} KB`;
      return `${(v / 1024 / 1024).toFixed(1)} MB`;
    },
    resumeBadgeText(f) {
      const ext = String((f == null ? void 0 : f.fileExtension) || "").replace(/^\./, "").toUpperCase();
      if (ext)
        return ext.length > 4 ? ext.slice(0, 4) : ext;
      const name = String((f == null ? void 0 : f.fileName) || "");
      const m = name.match(/\.([a-zA-Z0-9]+)$/);
      if (m) {
        const e = m[1].toUpperCase();
        return e.length > 4 ? e.slice(0, 4) : e;
      }
      return "CV";
    },
    async onOpenResume(item) {
      var _a;
      let url = item == null ? void 0 : item.fileUrl;
      if (!url && (item == null ? void 0 : item.fileId)) {
        try {
          const res = await common_api_index.api.getFileInfo(item.fileId);
          url = (_a = res == null ? void 0 : res.data) == null ? void 0 : _a.fileUrl;
        } catch (e) {
          common_vendor.index.__f__("error", "at pages/user/resume.vue:213", e);
        }
      }
      if (!url) {
        common_vendor.index.showToast({ title: "暂无可预览链接", icon: "none" });
        return;
      }
      common_vendor.index.showActionSheet({
        itemList: ["复制文件链接", "下载并打开"],
        success: (tap) => {
          if (tap.tapIndex === 0) {
            common_vendor.index.setClipboardData({ data: url });
            common_vendor.index.showToast({ title: "已复制", icon: "none" });
            return;
          }
          common_vendor.index.downloadFile({
            url,
            success: (dr) => {
              if (dr.statusCode === 200 && dr.tempFilePath) {
                common_vendor.index.openDocument({
                  filePath: dr.tempFilePath,
                  fail: () => {
                    common_vendor.index.showToast({ title: "无法打开该类型", icon: "none" });
                  }
                });
              } else {
                common_vendor.index.showToast({ title: "下载失败", icon: "none" });
              }
            },
            fail: () => {
              common_vendor.index.showToast({ title: "下载失败", icon: "none" });
            }
          });
        }
      });
    },
    onDeleteResume(item) {
      if (!(item == null ? void 0 : item.fileId))
        return;
      common_vendor.index.showModal({
        title: "删除简历",
        content: `确定删除「${item.fileName || "该文件"}」？`,
        success: async (res) => {
          var _a;
          if (!res.confirm)
            return;
          try {
            await common_api_index.api.deleteFile(item.fileId);
            common_vendor.index.showToast({ title: "已删除", icon: "success" });
            await this.loadResumeList();
          } catch (e) {
            common_vendor.index.showToast({ title: ((_a = e == null ? void 0 : e.data) == null ? void 0 : _a.message) || (e == null ? void 0 : e.message) || "删除失败", icon: "none" });
          }
        }
      });
    }
  }
};
function _sfc_render(_ctx, _cache, $props, $setup, $data, $options) {
  return common_vendor.e({
    a: common_vendor.t($options.resumeToolbarTitle),
    b: common_vendor.t($data.resumeUploading ? "上传中" : "上传"),
    c: $data.resumeUploading ? 1 : "",
    d: common_vendor.o((...args) => $options.onUploadResume && $options.onUploadResume(...args), "92"),
    e: $data.resumeLoading
  }, $data.resumeLoading ? {} : !$data.resumeList.length ? {} : {
    g: common_vendor.f($data.resumeList, (f, ri, i0) => {
      return {
        a: common_vendor.t($options.resumeBadgeText(f)),
        b: common_vendor.t(f.fileName || "未命名文件"),
        c: common_vendor.t($options.formatResumeTime(f.createdTime)),
        d: common_vendor.t($options.formatResumeSize(f.fileSize)),
        e: common_vendor.o(($event) => $options.onOpenResume(f), f.fileId || ri),
        f: common_vendor.o(($event) => $options.onOpenResume(f), f.fileId || ri),
        g: common_vendor.o(($event) => $options.onDeleteResume(f), f.fileId || ri),
        h: f.fileId || ri
      };
    })
  }, {
    f: !$data.resumeList.length
  });
}
const MiniProgramPage = /* @__PURE__ */ common_vendor._export_sfc(_sfc_main, [["render", _sfc_render], ["__scopeId", "data-v-9449ecd4"]]);
wx.createPage(MiniProgramPage);
//# sourceMappingURL=../../../.sourcemap/mp-weixin/pages/user/resume.js.map
