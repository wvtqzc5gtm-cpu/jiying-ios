// LINKS · iOS 原生桥
// 由 scripts/build-native-bridge.mjs 打包成 ios-app/www/native-bridge.js。
// 仅在 Capacitor 原生容器内生效；普通浏览器里 isNative() 返回 false，不会调用任何插件。
import { Capacitor, registerPlugin } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

// iOS 端由 App/SceneDelegate.swift 里的 LinksPhotoPlugin 提供，直接写入系统相册
var LinksPhoto = registerPlugin('LinksPhoto');

var platform = 'web';
try {
  if (Capacitor && typeof Capacitor.getPlatform === 'function') platform = Capacitor.getPlatform();
} catch (err) { /* ignore */ }

var isNative = platform === 'ios' || platform === 'android';
if (isNative) document.documentElement.classList.add('is-native');

/**
 * 直接把 base64 成片写入系统相册（PHPhotoLibrary），不弹系统分享面板。
 * 原生插件缺失时会抛出 "... is not implemented" 异常，上层会回退到 saveAndShare。
 */
function saveToAlbum(opts) {
  if (!isNative) return Promise.reject(new Error('JYNative is only available inside the native app'));
  if (!opts || !opts.base64) return Promise.reject(new Error('没有可保存的成片数据'));
  return LinksPhoto.saveToAlbum({
    filename: opts.filename || 'LINKS-photo.jpg',
    base64: opts.base64
  }).then(function (res) {
    return { saved: true, filename: (res && res.filename) || opts.filename || 'LINKS-photo.jpg' };
  });
}

/**
 * 把 base64 图片写到缓存目录，再调起系统分享面板（旧版回退方案）。
 * 在 iOS 上，分享面板里的「存储图像」会把图片写入系统相册。
 */
function saveAndShare(opts) {
  if (!isNative) return Promise.reject(new Error('JYNative is only available inside the native app'));
  var path = 'exports/' + opts.filename;
  return Filesystem.writeFile({
    path: path,
    data: opts.base64,
    directory: Directory.Cache,
    recursive: true
  }).then(function () {
    return Filesystem.getUri({ path: path, directory: Directory.Cache });
  }).then(function (uri) {
    return Share.share({
      title: opts.title || 'LINKS · 拍立得',
      files: [uri.uri]
    }).then(function (res) {
      return { uri: uri.uri, activityType: res && res.activityType ? res.activityType : '', cancelled: false };
    }).catch(function (err) {
      // 官方 iOS Share 插件在用户关闭分享面板时会 reject("Share canceled")，
      // 这属于正常取消，不应被上层当成保存失败。
      var msg = String((err && (err.message || err)) || '');
      if (/cancel/i.test(msg)) return { uri: uri.uri, activityType: '', cancelled: true };
      throw err;
    });
  });
}

window.JYNative = {
  platform: platform,
  isNative: function () { return isNative; },
  saveToAlbum: saveToAlbum,
  saveAndShare: saveAndShare
};
