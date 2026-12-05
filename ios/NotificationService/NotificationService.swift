import UserNotifications

/// Template Notification Service Extension for rich image attachments.
/// Wire this target in Xcode (Notification Service Extension), enable App Groups if needed,
/// and set `mutable-content: 1` (already sent by Handles FCM APNs payload).
class NotificationService: UNNotificationServiceExtension {
  var contentHandler: ((UNNotificationContent) -> Void)?
  var bestAttemptContent: UNMutableNotificationContent?

  override func didReceive(
    _ request: UNNotificationRequest,
    withContentHandler contentHandler: @escaping (UNNotificationContent) -> Void
  ) {
    self.contentHandler = contentHandler
    bestAttemptContent = (request.content.mutableCopy() as? UNMutableNotificationContent)

    guard let bestAttemptContent else {
      contentHandler(request.content)
      return
    }

    let userInfo = request.content.userInfo
    let imageUrlString =
      (userInfo["imageUrl"] as? String)
      ?? ((userInfo["fcm_options"] as? [String: Any])?["image"] as? String)
      ?? ""

    guard let url = URL(string: imageUrlString), url.scheme == "https" else {
      contentHandler(bestAttemptContent)
      return
    }

    let task = URLSession.shared.downloadTask(with: url) { [weak self] location, _, _ in
      defer {
        self?.contentHandler?(bestAttemptContent)
      }
      guard let location, let self else { return }
      let tmp = URL(fileURLWithPath: NSTemporaryDirectory())
        .appendingPathComponent(UUID().uuidString)
        .appendingPathExtension("jpg")
      do {
        try FileManager.default.moveItem(at: location, to: tmp)
        let attachment = try UNNotificationAttachment(identifier: "image", url: tmp, options: nil)
        bestAttemptContent.attachments = [attachment]
      } catch {
        // Keep plain notification if download/attachment fails.
      }
    }
    task.resume()
  }

  override func serviceExtensionTimeWillExpire() {
    if let contentHandler, let bestAttemptContent {
      contentHandler(bestAttemptContent)
    }
  }
}
